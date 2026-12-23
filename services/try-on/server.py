"""Free Virtual Try-On service for one computer.

Runs the open FASHN VTON 1.5 model (Apache 2.0) and answers in the same format
as the paid FASHN service, so that the web app can use either of them. Photos
stay on this computer: they are kept in memory only and are never logged.

    python server.py --download    fetch the model once, about 2 GB
    python server.py               start the service

See README.md for the installation.
"""

import argparse
import base64
import hmac
import io
import json
import logging
import os
import queue
import sys
import threading
import time
import types
import urllib.request
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

WEIGHTS = Path(__file__).parent / "weights"
KEY = os.environ.get("TRY_ON_LOCAL_KEY", "local")
MAX_REQUEST_BYTES = 20 * 1024 * 1024
MAX_GARMENT_BYTES = 10 * 1024 * 1024
MAX_WAITING = 5
KEEP_SECONDS = 60 * 60
CATEGORIES = ("tops", "bottoms", "one-pieces")

log = logging.getLogger("try-on")


class TryOnError(Exception):
    """A failure with one of the error names that the paid service uses."""

    def __init__(self, name):
        super().__init__(name)
        self.name = name


def leave_out_human_parser():
    """Replaces the one part of the model that has a non-commercial license.

    The pipeline always calls the human parser, but it ignores the answer when
    the person is not masked and the garment image is treated as a flat photo,
    which is how this service uses it. So an empty answer changes nothing.
    """
    import numpy as np

    class NoParser:
        def __init__(self, **_):
            pass

        def predict(self, _image):
            return np.zeros((1, 1), dtype=np.uint8)

    module = types.ModuleType("fashn_human_parser")
    module.FashnHumanParser = NoParser
    module.CATEGORY_TO_BODY_COVERAGE = {
        "tops": "upper",
        "bottoms": "lower",
        "one-pieces": "full",
    }
    module.BODY_COVERAGE_TO_LABELS = {"upper": [], "lower": [], "full": []}
    module.IDENTITY_LABELS = []
    module.LABELS_TO_IDS = {}
    sys.modules["fashn_human_parser"] = module


def download_weights():
    from huggingface_hub import hf_hub_download

    hf_hub_download("fashn-ai/fashn-vton-1.5", "model.safetensors", local_dir=WEIGHTS)
    for name in ("yolox_l.onnx", "dw-ll_ucoco_384.onnx"):
        hf_hub_download("fashn-ai/DWPose", name, local_dir=WEIGHTS / "dwpose")


class Model:
    def __init__(self, steps):
        leave_out_human_parser()
        import torch
        from fashn_vton import TryOnPipeline

        self.pipeline = TryOnPipeline(weights_dir=str(WEIGHTS))
        on_cpu = self.pipeline.device.type == "cpu"
        # Some processors calculate almost three times faster in this format.
        # PyTorch has no public check for it, so a missing one means "no".
        is_faster = getattr(torch.cpu, "_is_avx512_bf16_supported", lambda: False)
        if on_cpu and is_faster():
            self.pipeline.inference_dtype = torch.bfloat16
            self.pipeline.tryon_model.to(torch.bfloat16)
        self.steps = steps or (20 if on_cpu else 30)
        log.info(
            "Ready on %s with %s steps, %s",
            self.pipeline.device,
            self.steps,
            self.pipeline.inference_dtype,
        )

    def dress(self, person, garment, category):
        result = self.pipeline(
            person_image=person,
            garment_image=garment,
            category=category,
            garment_photo_type="flat-lay",
            segmentation_free=True,
            num_timesteps=self.steps,
        )
        return result.images[0]


def open_image(data):
    from PIL import Image, UnidentifiedImageError

    try:
        image = Image.open(io.BytesIO(data))
        # Transparent product images would otherwise turn black.
        if image.mode in ("RGBA", "LA", "P"):
            image = image.convert("RGBA")
            background = Image.new("RGBA", image.size, "white")
            image = Image.alpha_composite(background, image)
        return image.convert("RGB")
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as error:
        raise TryOnError("ImageLoadError") from error


def download_garment(url):
    if not url.startswith("https://"):
        raise TryOnError("ImageLoadError")
    try:
        request = urllib.request.Request(url, headers={"User-Agent": "try-on"})
        with urllib.request.urlopen(request, timeout=20) as response:
            data = response.read(MAX_GARMENT_BYTES + 1)
    except OSError as error:
        raise TryOnError("ImageLoadError") from error
    if len(data) > MAX_GARMENT_BYTES:
        raise TryOnError("ImageLoadError")
    return open_image(data)


class Jobs:
    """Makes one picture at a time and forgets each one after an hour."""

    def __init__(self, model):
        self.model = model
        self.waiting = queue.Queue(maxsize=MAX_WAITING)
        self.answers = {}
        self.lock = threading.Lock()
        threading.Thread(target=self.work, daemon=True).start()

    def add(self, inputs):
        """Returns the job number. Raises queue.Full when too many wait."""
        job = str(uuid.uuid4())
        self.set(job, status="in_queue")
        try:
            self.waiting.put_nowait((job, inputs))
        except queue.Full:
            with self.lock:
                del self.answers[job]
            raise
        return job

    def set(self, job, **answer):
        with self.lock:
            now = time.monotonic()
            self.answers = {
                key: value
                for key, value in self.answers.items()
                if value["status"] in ("in_queue", "processing")
                or now - value["at"] < KEEP_SECONDS
            }
            self.answers[job] = {"error": None, "output": None, "at": now, **answer}

    def get(self, job):
        with self.lock:
            answer = self.answers.get(job)
        if answer is None:
            return None
        return {key: answer[key] for key in ("status", "error", "output")} | {"id": job}

    def work(self):
        while True:
            job, inputs = self.waiting.get()
            self.set(job, status="processing")
            started = time.monotonic()
            try:
                person = open_image(inputs["person"])
                garment = download_garment(inputs["garment_url"])
                picture = self.model.dress(person, garment, inputs["category"])
                buffer = io.BytesIO()
                picture.save(buffer, "JPEG", quality=92)
                encoded = base64.b64encode(buffer.getvalue()).decode()
                self.set(
                    job,
                    status="completed",
                    output=[f"data:image/jpeg;base64,{encoded}"],
                )
                log.info("Picture made in %.0f s", time.monotonic() - started)
            except Exception as error:  # noqa: BLE001 - one job must not stop the rest
                known = isinstance(error, TryOnError)
                name = error.name if known else "PipelineError"
                # The message could describe the photo, so only the type is logged.
                log.error("Picture failed: %s (%s)", name, type(error).__name__)
                self.set(job, status="failed", error={"name": name, "message": name})


def read_inputs(body):
    """Accepts the fields that the web app sends. Raises ValueError otherwise."""
    inputs = json.loads(body)["inputs"]
    prefix, _, encoded = inputs["model_image"].partition(";base64,")
    if not prefix.startswith("data:image/") or inputs["category"] not in CATEGORIES:
        raise ValueError
    return {
        "person": base64.b64decode(encoded, validate=True),
        "garment_url": str(inputs["garment_image"]),
        "category": inputs["category"],
    }


def create_handler(jobs):
    class Handler(BaseHTTPRequestHandler):
        def answer(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def allowed(self):
            # Websites open in a browser on this computer cannot send this header.
            given = self.headers.get("Authorization", "")
            if hmac.compare_digest(given.encode(), f"Bearer {KEY}".encode()):
                return True
            self.answer(401, {"error": "Unauthorized"})
            return False

        def do_POST(self):
            if not self.allowed():
                return
            length = int(self.headers.get("Content-Length") or 0)
            if self.path != "/v1/run" or not 0 < length <= MAX_REQUEST_BYTES:
                self.answer(404 if self.path != "/v1/run" else 413, {"error": "Refused"})
                return
            try:
                job = jobs.add(read_inputs(self.rfile.read(length)))
            except (ValueError, KeyError, TypeError, AttributeError):
                self.answer(400, {"error": "BadRequest"})
            except queue.Full:
                self.answer(429, {"error": "TooManyRequests"})
            else:
                self.answer(200, {"id": job, "error": None})

        def do_GET(self):
            if not self.allowed():
                return
            answer = jobs.get(self.path.removeprefix("/v1/status/"))
            if answer is None:
                self.answer(404, {"error": "NotFound"})
            else:
                self.answer(200, answer)

        def log_message(self, *_):
            """Keeps job numbers out of the output."""

    return Handler


def main():
    parser = argparse.ArgumentParser(description="Free Virtual Try-On service")
    parser.add_argument("--download", action="store_true", help="fetch the model")
    parser.add_argument("--port", type=int, default=8787)
    parser.add_argument("--steps", type=int, help="more steps: better, but slower")
    options = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")

    if options.download:
        download_weights()
        return
    if not (WEIGHTS / "model.safetensors").exists():
        sys.exit("The model is missing. Run: python server.py --download")
    jobs = Jobs(Model(options.steps))
    # Only this computer can connect.
    server = ThreadingHTTPServer(("127.0.0.1", options.port), create_handler(jobs))
    log.info("Listening on http://127.0.0.1:%s", options.port)
    server.serve_forever()


if __name__ == "__main__":
    main()

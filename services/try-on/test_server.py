"""Run with: python -m unittest. Needs Pillow, but not the AI model."""

import base64
import http.client
import io
import json
import threading
import time
import unittest
from http.server import ThreadingHTTPServer
from unittest import mock

from PIL import Image

import server


def jpeg(mode="RGB"):
    buffer = io.BytesIO()
    Image.new(mode, (60, 90), "red").save(buffer, "PNG")
    return buffer.getvalue()


class FakeModel:
    def __init__(self):
        self.go_on = threading.Event()
        self.go_on.set()
        self.calls = []

    def dress(self, person, garment, category):
        self.go_on.wait(5)
        self.calls.append((person.size, garment.mode, category))
        if category == "bottoms":
            raise RuntimeError("secret detail about the photo")
        return person


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.model = FakeModel()
        self.jobs = server.Jobs(self.model)
        self.http = ThreadingHTTPServer(
            ("127.0.0.1", 0), server.create_handler(self.jobs)
        )
        threading.Thread(target=self.http.serve_forever, daemon=True).start()
        patch = mock.patch.object(
            server, "download_garment", lambda _url: server.open_image(jpeg("RGBA"))
        )
        patch.start()
        self.addCleanup(patch.stop)
        self.addCleanup(self.http.server_close)
        self.addCleanup(self.http.shutdown)

    def call(self, method, path, body=None, key="local"):
        connection = http.client.HTTPConnection(*self.http.server_address)
        connection.request(method, path, body, {"Authorization": f"Bearer {key}"})
        response = connection.getresponse()
        return response.status, json.loads(response.read())

    def run_job(self, category="tops", photo=None):
        photo = base64.b64encode(jpeg() if photo is None else photo).decode()
        inputs = {
            "model_image": f"data:image/jpeg;base64,{photo}",
            "garment_image": "https://a.com/a.jpg",
            "category": category,
        }
        return self.call("POST", "/v1/run", json.dumps({"inputs": inputs}))

    def wait_for(self, job):
        for _ in range(100):
            _, answer = self.call("GET", f"/v1/status/{job}")
            if answer["status"] in ("completed", "failed"):
                return answer
            time.sleep(0.05)
        self.fail("The job did not finish")

    def test_makes_a_picture(self):
        status, started = self.run_job()
        self.assertEqual((status, started["error"]), (200, None))
        answer = self.wait_for(started["id"])
        self.assertEqual(answer["status"], "completed")
        prefix, data = answer["output"][0].split(";base64,")
        self.assertEqual(prefix, "data:image/jpeg")
        picture = Image.open(io.BytesIO(base64.b64decode(data)))
        self.assertEqual(picture.size, (60, 90))
        self.assertEqual(self.model.calls, [((60, 90), "RGB", "tops")])

    def test_failures_have_a_name_but_no_details(self):
        broken = self.wait_for(self.run_job(photo=b"text")[1]["id"])
        self.assertEqual(broken["error"]["name"], "ImageLoadError")
        with self.assertLogs("try-on", "ERROR") as logs:
            crashed = self.wait_for(self.run_job("bottoms")[1]["id"])
        self.assertEqual(crashed["error"]["name"], "PipelineError")
        self.assertNotIn("secret", str(logs.output) + str(crashed))
        # One failure does not stop the next picture.
        after = self.wait_for(self.run_job()[1]["id"])
        self.assertEqual(after["status"], "completed")

    def test_refuses_strangers_and_unusable_requests(self):
        self.assertEqual(self.call("POST", "/v1/run", "{}", key="x")[0], 401)
        self.assertEqual(self.call("GET", "/v1/status/x", key="x")[0], 401)
        self.assertEqual(self.call("GET", "/v1/status/x")[0], 404)
        for body in ("text", "{}", "[]", '{"inputs": {}}'):
            self.assertEqual(self.call("POST", "/v1/run", body)[0], 400)
        self.assertEqual(self.run_job("shoes")[0], 400)

    def test_limits_how_many_wait(self):
        self.model.go_on.clear()
        first = self.run_job()[1]["id"]
        while self.jobs.get(first)["status"] == "in_queue":
            time.sleep(0.01)
        answers = [self.run_job()[0] for _ in range(server.MAX_WAITING + 1)]
        self.assertEqual(answers, [200] * server.MAX_WAITING + [429])
        self.model.go_on.set()

    def test_forgets_finished_pictures(self):
        old = self.run_job()[1]["id"]
        self.wait_for(old)
        later = time.monotonic() + server.KEEP_SECONDS + 1
        with mock.patch.object(server.time, "monotonic", lambda: later):
            self.jobs.set("new", status="in_queue")
        self.assertIsNone(self.jobs.get(old))


class GarmentTest(unittest.TestCase):
    def test_only_opens_secure_addresses(self):
        for url in ("http://a.com/a.jpg", "file:///etc/passwd", ""):
            with self.assertRaises(server.TryOnError):
                server.download_garment(url)


if __name__ == "__main__":
    unittest.main()

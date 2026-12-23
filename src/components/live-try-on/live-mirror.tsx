"use client";

import { useEffect, useRef, useState } from "react";
import { ChoiceGroup } from "@/components/live-try-on/choice-group";
import {
  cameraProblems,
  useCamera,
  type Facing,
} from "@/components/live-try-on/use-camera";
import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { colorFor } from "@/lib/live-try-on/colors";
import { drawFrame, drawPhotoFrame } from "@/lib/live-try-on/draw";
import type { LiveBody } from "@/lib/live-try-on/fit";
import { createLightReader } from "@/lib/live-try-on/light";
import { fitPhoto, garmentPhotos } from "@/lib/live-try-on/photo-fit";
import {
  createPhotoLayer,
  type PhotoLayer,
} from "@/lib/live-try-on/photo-layer";
import { readPose, smoothPose, type Pose } from "@/lib/live-try-on/pose";
import { loadPoseReader, type PoseReader } from "@/lib/live-try-on/pose-model";
import type { LiveProduct } from "@/lib/live-try-on/products";
import { garmentShape } from "@/lib/live-try-on/shape";

const hints = {
  person: "Step into the picture, facing the camera.",
  shoulders: "Move so that both shoulders are in the picture.",
  legs: "Step back until your legs are in the picture.",
};
type Hint = keyof typeof hints;

/** Frames in a row before a hint appears, so that it does not flicker. */
const HINT_AFTER = 12;
const TIMER_SECONDS = 5;
/** Drawing that takes longer than this many milliseconds gets a break. */
const SLOW_DRAWING = 30;

type LiveMirrorProps = {
  products: LiveProduct[];
  initialProductId?: string;
  body: LiveBody;
};

export function LiveMirror({
  products,
  initialProductId,
  body,
}: LiveMirrorProps) {
  const { videoRef, isOn, facing, canSwitch, start, stop } = useCamera();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readerRef = useRef<PoseReader | null>(null);
  const photoLayerRef = useRef<PhotoLayer | null>(null);

  const [productId, setProductId] = useState(
    products.some(({ id }) => id === initialProductId)
      ? initialProductId!
      : products[0].id,
  );
  const product = products.find(({ id }) => id === productId)!;
  const [chosenColor, setColor] = useState<string>();
  const [chosenSize, setSize] = useState<string>();
  // A choice carries over to the next product when that one has it too.
  const color =
    product.colors.find((c) => c === chosenColor) ?? product.colors[0];
  const size =
    product.sizes.find(({ label }) => label === chosenSize) ??
    product.sizes.find(({ label }) => label === product.suggestedSize) ??
    product.sizes[Math.floor((product.sizes.length - 1) / 2)];

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>();
  const [hint, setHint] = useState<Hint | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [photo, setPhoto] = useState<string>();

  /** What the drawing loop shows. It reads this instead of restarting. */
  const garment = {
    category: product.category,
    cut: product.cut,
    chest: size?.chest,
    hips: size?.hips,
    length: size?.length,
  };
  const { photo: fabric } = product;
  const latest = useRef({ garment, color, body, fabric });
  useEffect(() => {
    latest.current = { garment, color, body, fabric };
  });

  useEffect(() => {
    if (!isOn || !fabric) return;
    photoLayerRef.current ??= createPhotoLayer();
    photoLayerRef.current?.load(fabric);
  }, [isOn, fabric]);

  async function open(wanted: Facing) {
    setMessage(undefined);
    setLoading(true);
    const problem = await start(wanted);
    if (problem) {
      setMessage(cameraProblems[problem]);
    } else if (!readerRef.current) {
      // The camera picture is already visible while this loads.
      try {
        readerRef.current = await loadPoseReader();
      } catch {
        stop();
        setMessage("The live mirror did not load. Try again.");
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    if (!isOn) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!video || !canvas || !context) return;

    let frame = 0;
    let lastTime = -1;
    let restUntil = 0;
    let pauseUntil = 0;
    const readLight = createLightReader();
    let pose: Pose | null = null;
    let waiting: Hint | null = null;
    let waited = 0;

    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (!video.videoWidth || video.currentTime === lastTime) return;
      if (performance.now() < pauseUntil) return;
      lastTime = video.currentTime;
      const { videoWidth: width, videoHeight: height } = video;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const reader = readerRef.current;
      if (!reader) {
        drawFrame(context, video, { width, height }, null);
        return;
      }

      // On a slow device the page gets as much time as the pose model.
      const looks = performance.now() >= restUntil;
      if (looks) {
        const { landmarks, took } = reader.read(video);
        restUntil = performance.now() + took;
        pose = landmarks
          ? smoothPose(pose, readPose(landmarks, width, height))
          : null;
      }
      const current = latest.current;
      const result = pose
        ? garmentShape(pose, current.garment, current.body)
        : null;
      const started = performance.now();
      const size = { width, height };
      const color = colorFor(current.color ?? null);
      const layer = photoLayerRef.current;
      const { fabric } = current;
      if (pose && result?.visible && fabric && layer?.has(fabric)) {
        const photo = garmentPhotos[fabric];
        const fit = fitPhoto(photo, pose, current.garment, current.body);
        const look = { color, light: readLight(video, started) };
        drawPhotoFrame(
          context,
          video,
          size,
          pose,
          result.shape,
          photo.longSleeves,
          (part) => layer.render(fabric, fit, look, size, part),
        );
      } else {
        drawFrame(
          context,
          video,
          size,
          result?.visible ? { shape: result.shape, color } : null,
        );
      }
      const drawing = performance.now() - started;
      pauseUntil = drawing > SLOW_DRAWING ? started + drawing * 2 : 0;

      if (!looks) return;
      const needs = result
        ? result.visible
          ? null
          : result.missing
        : "person";
      waited = needs === waiting ? waited + 1 : 0;
      waiting = needs;
      if (needs === null || waited === HINT_AFTER) setHint(needs);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [isOn, videoRef]);

  // The model holds memory outside of React until it is closed.
  useEffect(
    () => () => {
      readerRef.current?.close();
      readerRef.current = null;
      photoLayerRef.current?.close();
      photoLayerRef.current = null;
    },
    [],
  );
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );

  useEffect(() => {
    if (countdown === 0) return;
    const timer = setTimeout(() => {
      if (countdown > 1) {
        setCountdown(countdown - 1);
        return;
      }
      setCountdown(0);
      const canvas = canvasRef.current;
      if (!canvas) return;
      // Saved the way the visitor sees it, which is mirrored for a selfie.
      const copy = document.createElement("canvas");
      copy.width = canvas.width;
      copy.height = canvas.height;
      const context = copy.getContext("2d")!;
      if (facing === "user") {
        context.translate(copy.width, 0);
        context.scale(-1, 1);
      }
      context.drawImage(canvas, 0, 0);
      copy.toBlob(
        (blob) => blob && setPhoto(URL.createObjectURL(blob)),
        "image/jpeg",
        0.92,
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, facing]);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
      <div>
        <div className="relative flex min-h-80 items-center justify-center overflow-hidden bg-graphite text-graphite-foreground">
          {/* Only the canvas is shown. The video feeds it. */}
          <video ref={videoRef} playsInline muted className="hidden" />
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Camera picture of you with ${product.name}`}
            className={cn(
              "max-h-[75svh] max-w-full",
              !isOn && "hidden",
              facing === "user" && "-scale-x-100",
            )}
          />
          {isOn ? null : (
            <div className="grid max-w-md justify-items-center gap-5 p-8 text-center">
              <p className="leading-relaxed">
                Your camera picture stays on this device. FIT ID does not
                receive or save it.
              </p>
              <Button
                variant="secondary"
                size="lg"
                disabled={loading}
                onClick={() => open("user")}
              >
                {loading ? "Starting…" : "Start the camera"}
              </Button>
            </div>
          )}
          {countdown > 0 ? (
            <p
              aria-hidden
              className="absolute inset-0 flex items-center justify-center text-8xl font-medium text-white drop-shadow-lg"
            >
              {countdown}
            </p>
          ) : null}
        </div>
        <p role="status" className="mt-4 min-h-6 leading-relaxed">
          {message ??
            (isOn && loading
              ? "Loading the clothes. The first time this is about 20 MB."
              : isOn && hint
                ? hints[hint]
                : null)}
        </p>
        {isOn ? (
          <div className="mt-2 flex flex-wrap gap-3">
            <Button
              disabled={loading || countdown > 0}
              onClick={() => setCountdown(TIMER_SECONDS)}
            >
              Take a picture in {TIMER_SECONDS} seconds
            </Button>
            {canSwitch ? (
              <Button
                variant="outline"
                onClick={() => open(facing === "user" ? "environment" : "user")}
              >
                Switch camera
              </Button>
            ) : null}
            <Button variant="outline" onClick={stop}>
              Turn off the camera
            </Button>
          </div>
        ) : null}
        {photo ? (
          <div className="mt-8 border-t pt-8">
            <h2 className="mb-4 text-xl font-medium">Your picture</h2>
            {/* A local picture that no server can optimize. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              alt={`You with ${product.name}`}
              className="max-h-96 max-w-full"
            />
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild>
                <a href={photo} download="fit-id.jpg">
                  Save to this device
                </a>
              </Button>
              <Button variant="ghost" onClick={() => setPhoto(undefined)}>
                Discard
              </Button>
            </div>
          </div>
        ) : null}
      </div>
      <div className="grid content-start gap-7">
        <SelectField
          id="live-product"
          label="Product"
          options={Object.fromEntries(
            products.map(({ id, name, brand }) => [id, `${name}, ${brand}`]),
          )}
          value={productId}
          onChange={({ target }) => setProductId(target.value)}
        />
        {product.colors.length > 0 ? (
          <ChoiceGroup
            legend="Color"
            name="live-color"
            options={product.colors.map((name) => ({
              value: name,
              label: name,
              swatch: colorFor(name),
            }))}
            value={color ?? ""}
            onChange={setColor}
          />
        ) : null}
        {size ? (
          <ChoiceGroup
            legend="Size"
            name="live-size"
            options={product.sizes.map(({ label }) => ({
              value: label,
              label,
              note: label === product.suggestedSize ? "Your size" : undefined,
            }))}
            value={size.label}
            onChange={setSize}
          />
        ) : null}
        <p className="text-sm leading-relaxed text-muted-foreground">
          {product.isDemo ? "Demo product. " : ""}
          {fabric
            ? "The fabric is an AI-generated picture that follows your body, not a photo of this piece."
            : "This is a drawing based on the category, color and measurements, not a photo of the piece."}{" "}
          It gives an idea of width and length, not proof of fit.
        </p>
      </div>
    </div>
  );
}

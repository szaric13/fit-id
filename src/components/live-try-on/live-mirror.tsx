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
import { takeLostFocus } from "@/lib/focus";
import { cn } from "@/lib/utils";
import { colorFor } from "@/lib/live-try-on/colors";
import { drawFrame } from "@/lib/live-try-on/draw";
import { createFollower } from "@/lib/live-try-on/follower";
import type { LiveBody } from "@/lib/live-try-on/fit";
import {
  garmentBacks,
  garmentPhotos,
  type GarmentPhoto,
} from "@/lib/live-try-on/garments";
import { createLightReader } from "@/lib/live-try-on/light";
import {
  armParts,
  fitPhoto,
  upperLegs,
  type PhotoFit,
} from "@/lib/live-try-on/photo-fit";
import {
  createPhotoLayer,
  type PhotoLayer,
} from "@/lib/live-try-on/photo-layer";
import { createPace } from "@/lib/live-try-on/pace";
import { readPose } from "@/lib/live-try-on/pose";
import {
  loadPersonReader,
  loadPoseReader,
  type PersonReader,
  type PoseReader,
} from "@/lib/live-try-on/pose-model";
import type { LiveProduct } from "@/lib/live-try-on/products";
import { garmentShape, readFrame } from "@/lib/live-try-on/shape";

const hints = {
  person: "Step into the picture.",
  shoulders: "Move so that both shoulders are in the picture.",
  legs: "Step back until your legs are in the picture.",
  standing: "Stand up to see trousers on you.",
};
type Hint = keyof typeof hints;

/** Frames in a row before a hint appears, so that it does not flicker. */
const HINT_AFTER = 12;
const TIMER_SECONDS = 5;
/** A device that needs longer than this many milliseconds gets breaks. */
const NEEDS_BREAKS = 45;

type LiveMirrorProps = {
  products: LiveProduct[];
  initialProductId?: string;
  body: LiveBody;
  /** Shows how fast the mirror runs, to find out why it is slow somewhere. */
  showsSpeed?: boolean;
};

export function LiveMirror({
  products,
  initialProductId,
  body,
  showsSpeed = false,
}: LiveMirrorProps) {
  const { videoRef, isOn, facing, canSwitch, start, stop } = useCamera();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readerRef = useRef<PoseReader | null>(null);
  const photoLayerRef = useRef<PhotoLayer | null>(null);
  const personRef = useRef<
    PersonReader | "loading" | "failed" | "closed" | null
  >(null);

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

  const [wasUsed, setWasUsed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fabricLoading, setFabricLoading] = useState(false);
  /** Without the graphics that fabric needs, clothes are drawn. */
  const [onlyDrawn, setOnlyDrawn] = useState(false);
  const [speed, setSpeed] = useState<string>();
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
    if (!photoLayerRef.current || personRef.current) return;
    personRef.current = "loading";
    loadPersonReader().then(
      (reader) => {
        if (personRef.current === "loading") personRef.current = reader;
        else reader.close();
      },
      () => {
        if (personRef.current === "loading") personRef.current = "failed";
      },
    );
  }, [isOn, fabric]);

  async function open(wanted: Facing) {
    setMessage(undefined);
    setWasUsed(true);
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
    const follower = createFollower();
    let view: ReturnType<typeof follower.see> = null;
    const readLight = createLightReader();
    const pace = createPace();
    const took = { body: 0, person: 0, shown: 0, since: performance.now() };
    let waiting: Hint | null = null;
    let waited = 0;
    let lastShows = "";

    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (!video.videoWidth || video.currentTime === lastTime) return;
      lastTime = video.currentTime;
      const shrink = Math.min(
        pace.now.side / Math.max(video.videoWidth, video.videoHeight),
        1,
      );
      const width = Math.round(video.videoWidth * shrink);
      const height = Math.round(video.videoHeight * shrink);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        // Positions were measured in the old size.
        follower.reset();
      }
      const reader = readerRef.current;
      if (!reader) {
        drawFrame(context, video, { width, height }, null);
        return;
      }

      // On a slow device the page gets as much time as the pose model.
      const looks = performance.now() >= restUntil;
      let began = 0;
      if (looks) {
        began = performance.now();
        const { landmarks, world, took: time } = reader.read(video);
        took.body = time;
        restUntil = time > NEEDS_BREAKS ? performance.now() + time : 0;
        view = follower.see(
          landmarks ? readPose(landmarks, width, height, world) : null,
        );
      }
      const current = latest.current;
      const pose = view && view.pose;
      const result = pose
        ? garmentShape(
            pose,
            current.garment,
            current.body,
            view?.fromBehind ?? false,
          )
        : null;
      const size = { width, height };
      const color = colorFor(current.color ?? null);
      const layer = photoLayerRef.current;
      const person = personRef.current;
      const { fabric } = current;
      const isDrawn =
        !fabric || !layer || person === "failed" || person === "closed";
      const state = isDrawn ? "failed" : layer.state(fabric);
      const isLoading =
        state !== "failed" &&
        (state === "loading" || !person || person === "loading");
      const shows = `${isLoading} ${state === "failed"}`;
      if (shows !== lastShows) {
        lastShows = shows;
        setFabricLoading(isLoading);
        setOnlyDrawn(state === "failed");
      }
      if (isLoading) {
        drawFrame(context, video, size, null);
      } else if (
        result?.visible &&
        fabric &&
        layer &&
        state === "ready" &&
        person &&
        typeof person === "object"
      ) {
        // Fabric is shown only on the very picture that the models looked at.
        // Otherwise it would swim behind a moving person.
        if (!looks) return;
        const started = performance.now();
        const followed = follower.look(
          (crop) => {
            const seen = person.read(video, crop, size);
            took.person = seen.took;
            return seen;
          },
          {
            now: started,
            every: pace.now.maskEvery,
            withLegs: garmentPhotos[fabric].hemDepth > 1.25,
            size,
          },
        );
        if (!followed) return;
        const { pose, fromBehind, mask, silhouette } = followed;
        const { top: chest, width: unit, down } = readFrame(pose);
        const both: GarmentPhoto[] = [
          garmentPhotos[fabric],
          garmentBacks[fabric],
        ];
        const [photo, otherPhoto] = fromBehind ? both.reverse() : both;
        const fitted = (which: GarmentPhoto, seenSide?: PhotoFit) =>
          fitPhoto(
            which,
            pose,
            current.garment,
            current.body,
            silhouette,
            seenSide,
          );
        const fit = fitted(photo);
        const worn = layer.render(fabric, {
          camera: video,
          size,
          fromBehind,
          fit,
          otherFit: fitted(otherPhoto, fit),
          mask,
          arms: armParts(photo, pose, silhouette),
          legs: upperLegs(photo, pose),
          chest,
          unit,
          down,
          color,
          light: readLight(video, started),
        });
        context.drawImage(worn, 0, 0);

        const now = performance.now();
        pace.note(now - began);
        took.shown += 1;
        if (showsSpeed && now - took.since > 1000) {
          const perSecond = (took.shown * 1000) / (now - took.since);
          setSpeed(
            `${perSecond.toFixed(0)} pictures per second, ${pace.average.toFixed(0)} ms each ` +
              `(body ${took.body.toFixed(0)}, person ${took.person.toFixed(0)}), ` +
              `${width} × ${height}, mask 1:${pace.now.maskEvery}`,
          );
          took.shown = 0;
          took.since = now;
        }
      } else {
        drawFrame(
          context,
          video,
          size,
          result?.visible ? { shape: result.shape, color } : null,
        );
      }

      if (!looks) return;
      const needs = result
        ? result.visible
          ? null
          : result.missing
        : "person";
      waited = needs === waiting ? waited + 1 : 0;
      waiting = needs;
      if (needs === null ? waited === 0 : waited === HINT_AFTER) {
        setHint(needs);
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [isOn, videoRef, showsSpeed]);

  // The models hold memory outside of React until they are closed.
  useEffect(() => {
    if (personRef.current === "closed") personRef.current = null;
    return () => {
      readerRef.current?.close();
      readerRef.current = null;
      photoLayerRef.current?.close();
      photoLayerRef.current = null;
      if (personRef.current && typeof personRef.current === "object") {
        personRef.current.close();
      }
      personRef.current = "closed";
    };
  }, []);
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
                ref={wasUsed ? takeLostFocus : undefined}
                variant="secondary"
                size="lg"
                pending={loading}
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
            (isOn && (loading || fabricLoading)
              ? "Loading the clothes. The first time this is about 26 MB."
              : isOn && hint
                ? hints[hint]
                : null)}
        </p>
        {isOn && speed ? (
          <p className="mb-4 text-sm text-muted-foreground">{speed}</p>
        ) : null}
        {isOn ? (
          <div className="mt-2 flex flex-wrap gap-3">
            <Button
              ref={takeLostFocus}
              pending={loading || countdown > 0}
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
          {!onlyDrawn
            ? "The fabric is an AI-generated picture that follows your body, not a photo of this piece."
            : "This is a drawing based on the category, color and measurements, not a photo of the piece."}{" "}
          It gives an idea of width and length, not proof of fit.
        </p>
      </div>
    </div>
  );
}

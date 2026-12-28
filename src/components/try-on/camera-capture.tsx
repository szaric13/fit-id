"use client";

import { useEffect, useState } from "react";
import { cameraProblems, useCamera } from "@/components/live-try-on/use-camera";
import { Button } from "@/components/ui/button";
import { takeLostFocus } from "@/lib/focus";
import { cn } from "@/lib/utils";

const TIMER_SECONDS = 8;
/** Width divided by height of the photo that try-on services expect. */
const PORTRAIT = 2 / 3;

/** Takes an upright photo with a timer, so that one can step back first. */
export function CameraCapture({ onPhoto }: { onPhoto: (file: File) => void }) {
  const { videoRef, isOn, facing, start, stop } = useCamera();
  const [starting, setStarting] = useState(false);
  const [wasUsed, setWasUsed] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown === 0) return;
    const timer = setTimeout(() => {
      if (countdown > 1) {
        setCountdown(countdown - 1);
        return;
      }
      setCountdown(0);
      const video = videoRef.current;
      if (!video?.videoWidth) return;
      // The middle of the picture, because webcams film wide.
      const height = video.videoHeight;
      const width = Math.min(video.videoWidth, Math.round(height * PORTRAIT));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const left = (video.videoWidth - width) / 2;
      canvas
        .getContext("2d")!
        .drawImage(video, left, 0, width, height, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          onPhoto(new File([blob], "camera.jpg", { type: "image/jpeg" }));
          stop();
        },
        "image/jpeg",
        0.92,
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, onPhoto, stop, videoRef]);

  return (
    <div className="grid justify-items-start gap-4">
      <div
        className={cn(
          "relative aspect-[2/3] w-full max-w-60 overflow-hidden bg-graphite",
          !isOn && "hidden",
        )}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="Camera preview"
          className={cn(
            "h-full w-full object-cover",
            facing === "user" && "-scale-x-100",
          )}
        />
        {countdown > 0 ? (
          <p
            aria-hidden
            className="absolute inset-0 flex items-center justify-center text-7xl font-medium text-white drop-shadow-lg"
          >
            {countdown}
          </p>
        ) : null}
      </div>
      {isOn ? (
        <div className="flex flex-wrap gap-3">
          <Button
            ref={takeLostFocus}
            type="button"
            pending={countdown > 0}
            onClick={() => setCountdown(TIMER_SECONDS)}
          >
            Take photo in {TIMER_SECONDS} seconds
          </Button>
          <Button type="button" variant="ghost" onClick={stop}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button
          ref={wasUsed ? takeLostFocus : undefined}
          type="button"
          variant="outline"
          pending={starting}
          onClick={async () => {
            setWasUsed(true);
            setStarting(true);
            const failed = await start("user");
            setProblem(failed ? cameraProblems[failed] : undefined);
            setStarting(false);
          }}
        >
          {starting ? "Starting…" : "Use the camera"}
        </Button>
      )}
      <p role="status" className="text-sm text-destructive empty:hidden">
        {problem}
      </p>
    </div>
  );
}

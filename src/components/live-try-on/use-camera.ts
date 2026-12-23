"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Facing = "user" | "environment";
export type CameraProblem = "denied" | "missing" | "busy";

export const cameraProblems: Record<CameraProblem, string> = {
  denied:
    "The camera is blocked. Allow it for this site in your browser settings, then try again.",
  missing: "No camera was found on this device.",
  busy: "The camera did not start. Close other apps that use it, then try again.",
};

function problemFrom(error: unknown): CameraProblem {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "missing";
  }
  return "busy";
}

/**
 * Opens the camera into a video element. The camera is switched off as soon
 * as the page is left or hidden.
 */
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isOn, setIsOn] = useState(false);
  const [facing, setFacing] = useState<Facing>("user");
  const [canSwitch, setCanSwitch] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsOn(false);
  }, []);

  /** Returns what went wrong, or null. */
  const start = useCallback(
    async (wanted: Facing): Promise<CameraProblem | null> => {
      stop();
      // Missing on addresses without https, where browsers hide the camera.
      if (!navigator.mediaDevices?.getUserMedia) return "missing";
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: wanted,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
        const video = videoRef.current;
        if (!video) {
          // The page was left while the browser was still asking.
          stream.getTracks().forEach((track) => track.stop());
          return null;
        }
        streamRef.current = stream;
        video.srcObject = stream;
        await video.play();
        const devices = await navigator.mediaDevices.enumerateDevices();
        setCanSwitch(
          devices.filter(({ kind }) => kind === "videoinput").length > 1,
        );
        setFacing(wanted);
        setIsOn(true);
        return null;
      } catch (error) {
        stop();
        return problemFrom(error);
      }
    },
    [stop],
  );

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      stop();
    };
  }, [stop]);

  return { videoRef, isOn, facing, canSwitch, start, stop };
}

import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

/** Filled by scripts/copy-vision.mjs. The version comes from next.config.ts. */
const programPath = `/vision/wasm/${process.env.NEXT_PUBLIC_VISION_VERSION}`;
const modelPath = "/vision/pose_landmarker_lite_1.task";

/** Above this many milliseconds, the graphics processor is not a real one. */
const SLOW = 120;
/** The first pictures also prepare the model, so they do not count. */
const WARM_UP = 2;
const SAMPLES = 3;

export type PoseReader = {
  /** The person in the picture, and how many milliseconds it took to look. */
  read(video: HTMLVideoElement): {
    landmarks: NormalizedLandmark[] | undefined;
    took: number;
  };
  close(): void;
};

/**
 * Loads the pose model into the browser. Everything comes from this site, and
 * the pictures it looks at never leave the device.
 */
export async function loadPoseReader(): Promise<PoseReader> {
  const { FilesetResolver, PoseLandmarker } =
    await import("@mediapipe/tasks-vision");
  const program = await FilesetResolver.forVisionTasks(programPath);
  const create = (delegate: "GPU" | "CPU") =>
    PoseLandmarker.createFromOptions(program, {
      baseOptions: { modelAssetPath: modelPath, delegate },
      runningMode: "VIDEO",
      numPoses: 1,
    });

  let closed = false;
  let measuring = true;
  const times: number[] = [];
  let model = await create("GPU").catch(() => {
    measuring = false;
    return create("CPU");
  });

  /** Some browsers imitate a graphics processor, which is far slower. */
  function measure(took: number) {
    times.push(took);
    if (times.length < WARM_UP + SAMPLES) return;
    measuring = false;
    if (Math.min(...times.slice(WARM_UP)) < SLOW) return;
    create("CPU").then(
      (replacement) => {
        if (closed) {
          replacement.close();
          return;
        }
        model.close();
        model = replacement;
      },
      () => {
        // The slow one keeps working.
      },
    );
  }

  return {
    read(video) {
      const started = performance.now();
      const [landmarks] = model.detectForVideo(video, started).landmarks;
      const took = performance.now() - started;
      if (measuring) measure(took);
      return { landmarks, took };
    },
    close() {
      closed = true;
      model.close();
    },
  };
}

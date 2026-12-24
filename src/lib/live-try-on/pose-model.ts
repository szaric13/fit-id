import type { Landmark, NormalizedLandmark } from "@mediapipe/tasks-vision";
import {
  createMaskReader,
  type Crop,
  type PersonMask,
} from "@/lib/live-try-on/person-mask";

/** Filled by scripts/copy-vision.mjs. The version comes from next.config.ts. */
const programPath = `/vision/wasm/${process.env.NEXT_PUBLIC_VISION_VERSION}`;
const poseModelPath = "/vision/pose_landmarker_lite_1.task";
const maskModelPath = "/vision/selfie_multiclass_1.tflite";

/** Above this many milliseconds, the graphics processor is not a real one. */
const SLOW = 120;
/** The first pictures also prepare the model, so they do not count. */
const WARM_UP = 2;
const SAMPLES = 3;

type Delegate = "GPU" | "CPU";

/** Starts a model on the graphics processor, and moves it when that is slow. */
async function start<Model extends { close(): void }>(
  create: (delegate: Delegate) => Promise<Model>,
) {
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
    run<Result>(look: (model: Model) => Result) {
      const started = performance.now();
      const result = look(model);
      const took = performance.now() - started;
      if (measuring) measure(took);
      return { result, took };
    },
    close() {
      closed = true;
      model.close();
    },
  };
}

export type PoseReader = {
  /** The person in the picture, and how many milliseconds it took to look. */
  read(video: HTMLVideoElement): {
    landmarks: NormalizedLandmark[] | undefined;
    /** The same joints in meters, which also tells how the person is turned. */
    world: Landmark[] | undefined;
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
  const model = await start((delegate) =>
    PoseLandmarker.createFromOptions(program, {
      baseOptions: { modelAssetPath: poseModelPath, delegate },
      runningMode: "VIDEO",
      numPoses: 1,
    }),
  );
  return {
    read(video) {
      const { result, took } = model.run((pose) =>
        pose.detectForVideo(video, performance.now()),
      );
      const [landmarks] = result.landmarks;
      const [world] = result.worldLandmarks;
      return { landmarks, world, took };
    },
    close: () => model.close(),
  };
}

export type PersonReader = {
  read(
    video: HTMLVideoElement,
    crop: Crop,
    size: { width: number; height: number },
  ): { mask: PersonMask; took: number };
  close(): void;
};

/** Loads the model that tells hair, skin and clothes apart. */
export async function loadPersonReader(): Promise<PersonReader> {
  const { FilesetResolver, ImageSegmenter } =
    await import("@mediapipe/tasks-vision");
  const program = await FilesetResolver.forVisionTasks(programPath);
  const model = await start(async (delegate) =>
    createMaskReader(
      await ImageSegmenter.createFromOptions(program, {
        baseOptions: { modelAssetPath: maskModelPath, delegate },
        runningMode: "VIDEO",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      }),
    ),
  );
  return {
    read(video, crop, size) {
      const { result, took } = model.run((reader) =>
        reader.read(video, crop, size),
      );
      return { mask: result, took };
    },
    close: () => model.close(),
  };
}

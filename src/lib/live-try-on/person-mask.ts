import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import type { Pose } from "@/lib/live-try-on/pose";
import { readFrame } from "@/lib/live-try-on/shape";

/** The model looks at small squares, so it gets only the part with a person. */
export const MASK_SIZE = 256;
/** Light is compared in this many fields per side. */
export const LIGHT_SIZE = 24;

/** A square of the camera picture, in pixels. */
export type Crop = { x: number; y: number; side: number };

export type PersonMask = {
  crop: Crop;
  /** Per pixel: hair and face, other skin, clothes, and the whole person. */
  pixels: Uint8Array;
  /** The same square of the camera picture. */
  colors: Uint8ClampedArray;
  /** Where the clothes are lighter or darker than on average, 128 is equal. */
  light: Uint8Array;
};

/** Order of the classes in the selfie multiclass model. */
const HAIR = 1;
const BODY_SKIN = 2;
const FACE_SKIN = 3;
const CLOTHES = 4;
const OTHERS = 5;

/** The square around head, upper body and hands. */
export function cropAround(
  pose: Pose,
  size: { width: number; height: number },
  /** For clothes that reach below the hips. */
  withLegs = false,
): Crop {
  const { width, torso } = readFrame(pose);
  const points = [
    pose.leftEar,
    pose.rightEar,
    pose.leftShoulder,
    pose.rightShoulder,
    ...[
      pose.leftElbow,
      pose.rightElbow,
      pose.leftHand,
      pose.rightHand,
      pose.leftHip,
      pose.rightHip,
      ...(withLegs
        ? [pose.leftKnee, pose.rightKnee, pose.leftAnkle, pose.rightAnkle]
        : []),
    ].filter(({ visibility }) => visibility >= 0.4),
  ];
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const left = Math.max(Math.min(...xs) - width * 0.45, 0);
  const right = Math.min(Math.max(...xs) + width * 0.45, size.width);
  const top = Math.max(Math.min(...ys) - width * 0.65, 0);
  const bottom = Math.min(Math.max(...ys) + torso * 0.45, size.height);
  const side = Math.max(right - left, bottom - top, 32);
  return {
    x: (left + right - side) / 2,
    y: (top + bottom - side) / 2,
    side,
  };
}

/** Keeps the old square while it still fits, so that edges do not jump. */
export function steadyCrop(previous: Crop | null, wanted: Crop): Crop {
  if (!previous) return wanted;
  const slack = previous.side * 0.08;
  const fits =
    wanted.side <= previous.side &&
    wanted.side >= previous.side * 0.75 &&
    Math.abs(wanted.x + wanted.side / 2 - (previous.x + previous.side / 2)) <=
      slack &&
    Math.abs(wanted.y + wanted.side / 2 - (previous.y + previous.side / 2)) <=
      slack;
  if (fits) return previous;
  const side = wanted.side * 1.08;
  const grow = (side - wanted.side) / 2;
  return { x: wanted.x - grow, y: wanted.y - grow, side };
}

type Place = Pick<ReturnType<typeof readFrame>, "top" | "width">;

/** Moves a square with the person, while an older mask is still in use. */
export function followBody(crop: Crop, from: Place, to: Place): Crop {
  const growth = to.width / from.width;
  return {
    x: to.top.x + (crop.x - from.top.x) * growth,
    y: to.top.y + (crop.y - from.top.y) * growth,
    side: crop.side * growth,
  };
}

/**
 * Large differences of light on the clothes that someone wears, such as a
 * window on one side. Prints and small folds are too small to be kept.
 */
export function lightOnClothes(
  colors: Uint8ClampedArray,
  clothes: (pixel: number) => boolean,
): Uint8Array {
  const count = LIGHT_SIZE * LIGHT_SIZE;
  const sums = new Float32Array(count);
  const amounts = new Float32Array(count);
  let total = 0;
  let amount = 0;
  for (let pixel = 0; pixel < MASK_SIZE * MASK_SIZE; pixel += 1) {
    if (!clothes(pixel)) continue;
    const [r, g, b] = [0, 1, 2].map((c) => colors[pixel * 4 + c]);
    const value = 0.299 * r + 0.587 * g + 0.114 * b;
    const column = Math.floor(((pixel % MASK_SIZE) * LIGHT_SIZE) / MASK_SIZE);
    const row = Math.floor(
      (Math.floor(pixel / MASK_SIZE) * LIGHT_SIZE) / MASK_SIZE,
    );
    sums[row * LIGHT_SIZE + column] += value;
    amounts[row * LIGHT_SIZE + column] += 1;
    total += value;
    amount += 1;
  }
  const light = new Uint8Array(count).fill(128);
  if (amount === 0) return light;
  // Dark clothes hardly show light, so small differences do not count much.
  const average = total / amount + 45;
  const reach = 3;
  for (let row = 0; row < LIGHT_SIZE; row += 1) {
    for (let column = 0; column < LIGHT_SIZE; column += 1) {
      let sum = 0;
      let weight = 0;
      for (let y = row - reach; y <= row + reach; y += 1) {
        for (let x = column - reach; x <= column + reach; x += 1) {
          if (x < 0 || y < 0 || x >= LIGHT_SIZE || y >= LIGHT_SIZE) continue;
          sum += sums[y * LIGHT_SIZE + x];
          weight += amounts[y * LIGHT_SIZE + x];
        }
      }
      if (weight < 40) continue;
      const ratio = (sum / weight + 45) / average;
      light[row * LIGHT_SIZE + column] =
        128 * Math.min(Math.max(ratio, 0.7), 1.3);
    }
  }
  return light;
}

export type MaskReader = {
  /** `size` is the size in which the crop is measured. */
  read(
    picture: CanvasImageSource,
    crop: Crop,
    size: { width: number; height: number },
  ): PersonMask;
  close(): void;
};

export function createMaskReader(segmenter: ImageSegmenter): MaskReader {
  const small = document.createElement("canvas");
  small.width = MASK_SIZE;
  small.height = MASK_SIZE;
  const context = small.getContext("2d", { willReadFrequently: true })!;

  return {
    read(picture, crop, { width, height }) {
      const pixels = new Uint8Array(MASK_SIZE * MASK_SIZE * 4);
      const { x, y, side } = crop;
      const scale = MASK_SIZE / side;
      context.fillStyle = "#777";
      context.fillRect(0, 0, MASK_SIZE, MASK_SIZE);
      context.drawImage(
        picture,
        -x * scale,
        -y * scale,
        width * scale,
        height * scale,
      );
      const result = segmenter.segmentForVideo(small, performance.now());
      const classes = result.confidenceMasks!.map((mask) =>
        mask.getAsFloat32Array(),
      );
      result.close();
      for (let i = 0; i < MASK_SIZE * MASK_SIZE; i += 1) {
        pixels[i * 4] = (classes[HAIR][i] + classes[FACE_SKIN][i]) * 255;
        pixels[i * 4 + 1] = (classes[BODY_SKIN][i] + classes[OTHERS][i]) * 255;
        pixels[i * 4 + 2] = classes[CLOTHES][i] * 255;
        pixels[i * 4 + 3] = (1 - classes[0][i]) * 255;
      }
      const colors = context.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
      const light = lightOnClothes(colors, (i) => pixels[i * 4 + 2] > 150);
      return { crop, pixels, colors, light };
    },
    close: () => segmenter.close(),
  };
}

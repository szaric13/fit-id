import type { Point, Pose } from "@/lib/live-try-on/pose";
import {
  COLOR_SIZE,
  MASK_SIZE,
  type PersonMask,
} from "@/lib/live-try-on/person-mask";
import {
  isVisible,
  readArm,
  readFrame,
  type Side,
} from "@/lib/live-try-on/shape";

/** What the mask says about the body, in shoulder joint distances. */
export type Silhouette = {
  /** How far the body was turned then, see Turn. */
  lean: number;
  /**
   * Half widths at chest, waist and hips, on the left and on the right. Null
   * when not visible.
   */
  halves: Record<"left" | "right", (number | null)[]>;
  /**
   * How high the shoulders are above their joints, on the left and on the
   * right, halfway between neck and arm.
   */
  shoulders: [number | null, number | null];
  /** Where the clothes begin below the neck, measured from the shoulders. */
  collar: number | null;
  /** Where the old top ends, when 1 is at the hips. */
  hem: number | null;
  /** From the middle to the left and right side of the neck. */
  neck: [number | null, number | null];
  /** From the middle of the left and right upper arm to its outer edge. */
  arms: [number | null, number | null];
  /**
   * Where short sleeves end on the left and right upper arm, from 0 to 1. Null
   * stands for long sleeves.
   */
  sleeves: [number | null, number | null];
};

/** Shares of the way from the shoulders to the hips. */
export const SILHOUETTE_ROWS = [0.3, 0.65, 1] as const;
/** Where the upper arm is measured, from shoulder to elbow. */
const ARM_AT = 0.55;
/** Halfway between neck and arm, in shoulder joint distances. */
export const SHOULDER_AT = 0.36;
const FACE = 0;
const SKIN = 1;
const CLOTHES = 2;
const PERSON = 3;
/** Turned further than this, an arm hangs in front of the body. */
const SIDEWAYS = 0.6;

/**
 * Whether an arm is in front of the body at these heights, measured from the
 * shoulders. The outline then belongs to the arm and says nothing.
 */
function isCovered(pose: Pose, from: number, to: number, halfWidth: number) {
  const frame = readFrame(pose);
  const { top, across, down } = frame;
  return ([1, -1] as const).some((side) => {
    const { shoulder, bend, end, wrist, hand, seen } = readArm(
      pose,
      frame,
      side,
    );
    if (!seen) return false;
    const tip = {
      x: hand.x + (hand.x - wrist.x) * 0.8,
      y: hand.y + (hand.y - wrist.y) * 0.8,
    };
    return [
      [shoulder, bend],
      [bend, end],
      [end, tip],
    ].some(([a, b], part) =>
      [0.2, 0.4, 0.6, 0.8, 1].some((share) => {
        // The upper arm begins at the body.
        if (part === 0 && share < 0.5) return false;
        const x = a.x + (b.x - a.x) * share - top.x;
        const y = a.y + (b.y - a.y) * share - top.y;
        const below = x * down.x + y * down.y;
        const sideways = Math.abs(x * across.x + y * across.y);
        return below > from && below < to && sideways < halfWidth;
      }),
    );
  });
}

export function readSilhouette(mask: PersonMask, pose: Pose): Silhouette {
  const frame = readFrame(pose);
  const { at, width, torso, top, across, down, lean } = frame;
  const isSideways = Math.abs(lean) > SIDEWAYS;
  const { crop, pixels } = mask;
  const value = ({ x, y }: Point, channel: number) => {
    const column = Math.floor(((x - crop.x) / crop.side) * MASK_SIZE);
    const row = Math.floor(((y - crop.y) / crop.side) * MASK_SIZE);
    if (column < 0 || row < 0 || column >= MASK_SIZE || row >= MASK_SIZE) {
      return null;
    }
    return pixels[(row * MASK_SIZE + column) * 4 + channel];
  };
  const step = Math.max(crop.side / MASK_SIZE, 1);

  /** Clothes end at the body's edge, or where an arm begins. */
  const reach = (side: Side, below: number) => {
    if (isSideways) {
      // Whatever is seen there, arms included, is as wide as the body.
      for (let out = 0; out < width * 1.1; out += step) {
        const person = value(at(side * out, below), PERSON);
        if (person === null) return null;
        if (person < 128) return out > width * 0.1 ? out : null;
      }
      return null;
    }
    if (
      isCovered(pose, below - width * 0.16, below + width * 0.16, width * 0.5)
    ) {
      return null;
    }
    const { shoulder, bend, end } = readArm(pose, frame, side);
    let limit = Infinity;
    for (const [from, to] of [
      [shoulder, bend],
      [bend, end],
    ]) {
      const depth = (point: Point) =>
        (point.x - top.x) * down.x + (point.y - top.y) * down.y;
      const [a, b] = [depth(from), depth(to)];
      if (below < Math.min(a, b) || below > Math.max(a, b) || a === b) continue;
      const share = (below - a) / (b - a);
      const x = from.x + (to.x - from.x) * share;
      const y = from.y + (to.y - from.y) * share;
      const sideways = ((x - top.x) * across.x + (y - top.y) * across.y) * side;
      if (sideways > width * 0.35) {
        limit = Math.min(limit, sideways - width * 0.1);
      }
    }
    for (let out = width * 0.2; out < width * 1.1; out += step) {
      const clothes = value(at(side * out, below), CLOTHES);
      if (clothes === null) return null;
      if (clothes < 128) return out;
      if (out >= limit) return limit;
    }
    return null;
  };
  const halvesOn = (side: Side) =>
    SILHOUETTE_ROWS.map((share) => {
      const half = reach(side, torso * share);
      return half && half / width;
    });
  const halves = { left: halvesOn(1), right: halvesOn(-1) };

  let collar: number | null = null;
  let seenSkin = false;
  for (let below = -width * 0.7; below < width * 0.3; below += step) {
    const point = at(0, below);
    const [face, skin, clothes] = [FACE, SKIN, CLOTHES].map((channel) =>
      value(point, channel),
    );
    if (face === null || skin === null || clothes === null) break;
    if (face > 128 || skin > 128) seenSkin = true;
    else if (seenSkin && clothes > 128) {
      collar = below / width;
      break;
    }
  }
  const shoulderOn = (side: Side) => {
    const isBody = (above: number) => {
      const point = at(side * SHOULDER_AT * width, -above);
      return (
        Math.max(value(point, SKIN) ?? 0, value(point, CLOTHES) ?? 0) > 128
      );
    };
    if (isSideways || !isBody(0)) return null;
    let above = 0;
    while (above < width * 0.5 && isBody(above)) above += step;
    // Hair or a hood would make the shoulder look much higher.
    return above < width * 0.45 ? above / width : null;
  };
  const shoulders: Silhouette["shoulders"] = [shoulderOn(1), shoulderOn(-1)];

  const neckSide = (side: Side) => {
    const isBare = (out: number) => {
      const point = at(side * out, -width * 0.27);
      return Math.max(value(point, SKIN) ?? 0, value(point, FACE) ?? 0) > 128;
    };
    if (isSideways || !isBare(0)) return null;
    let out = 0;
    while (out < width * 0.4 && isBare(out)) out += step;
    return out / width;
  };
  const neck: Silhouette["neck"] = [neckSide(1), neckSide(-1)];

  const arms = ([1, -1] as const).map((side) => {
    const { shoulder, bend } = readArm(pose, frame, side);
    const length = Math.hypot(bend.x - shoulder.x, bend.y - shoulder.y);
    if (length < width * 0.3) return null;
    const middle = {
      x: shoulder.x + (bend.x - shoulder.x) * ARM_AT,
      y: shoulder.y + (bend.y - shoulder.y) * ARM_AT,
    };
    // Away from the body, also when the arm is raised.
    const outward = {
      x: ((bend.y - shoulder.y) / length) * side,
      y: (-(bend.x - shoulder.x) / length) * side,
    };
    const isArm = (out: number) => {
      const point = {
        x: middle.x + outward.x * out,
        y: middle.y + outward.y * out,
      };
      return (
        Math.max(value(point, SKIN) ?? 0, value(point, CLOTHES) ?? 0) > 128
      );
    };
    if (!isArm(0)) return null;
    let out = 0;
    while (out < width * 0.4 && isArm(out)) out += step;
    return out < width * 0.38 ? out / width : null;
  }) as Silhouette["arms"];

  const sleeves = ([1, -1] as const).map((side) => {
    const { shoulder, bend } = readArm(pose, frame, side);
    let last: number | null = null;
    for (let along = 0.3; along <= 1; along += 0.02) {
      const point = {
        x: shoulder.x + (bend.x - shoulder.x) * along,
        y: shoulder.y + (bend.y - shoulder.y) * along,
      };
      if ((value(point, SKIN) ?? 0) > 128) return last ?? 0;
      if ((value(point, CLOTHES) ?? 0) > 128) last = along;
    }
    // No skin until the elbow: these are long sleeves.
    return null;
  }) as Silhouette["sleeves"];
  return {
    lean,
    halves,
    shoulders,
    collar,
    hem: findHem(mask, pose),
    neck,
    arms,
    sleeves,
  };
}

/** Colors have to differ by this much where a top meets the trousers. */
const HEM_CONTRAST = 42;

/**
 * Looks for the line between top and trousers: the height at which the clothes
 * above and below differ the most. Wide bands keep stripes from being found.
 */
function findHem({ crop, pixels, colors }: PersonMask, pose: Pose) {
  if (!colors || !isVisible(pose.leftHip, pose.rightHip)) return null;
  const { at, width, torso, lean } = readFrame(pose);
  // An arm in front of the hem would be taken for one.
  if (
    Math.abs(lean) < SIDEWAYS &&
    isCovered(pose, torso * 0.55, torso * 1.5, width * 0.36)
  ) {
    return null;
  }
  const step = 0.02;
  const band = 6;
  const rows: (number[] | null)[] = [];
  for (let depth = 0.62; depth <= 1.5; depth += step) {
    const sum = [0, 0, 0];
    let count = 0;
    for (let sideways = -0.28; sideways <= 0.28; sideways += 0.04) {
      const { x, y } = at(sideways * width, depth * torso);
      const column = Math.floor(((x - crop.x) / crop.side) * MASK_SIZE);
      const row = Math.floor(((y - crop.y) / crop.side) * MASK_SIZE);
      if (column < 0 || row < 0 || column >= MASK_SIZE || row >= MASK_SIZE) {
        continue;
      }
      const index = (row * MASK_SIZE + column) * 4;
      if (pixels[index + CLOTHES] < 160) continue;
      const colorIndex =
        (Math.floor((row * COLOR_SIZE) / MASK_SIZE) * COLOR_SIZE +
          Math.floor((column * COLOR_SIZE) / MASK_SIZE)) *
        4;
      sum[0] += colors[colorIndex];
      sum[1] += colors[colorIndex + 1];
      sum[2] += colors[colorIndex + 2];
      count += 1;
    }
    rows.push(count >= 5 ? sum.map((value) => value / count) : null);
  }
  const mean = (from: number) => {
    const part = rows.slice(from, from + band).filter((row) => row !== null);
    if (part.length < band - 1) return null;
    return [0, 1, 2].map(
      (i) => part.reduce((sum, row) => sum + row[i], 0) / part.length,
    );
  };
  let best = { contrast: HEM_CONTRAST, depth: null as number | null };
  for (let i = band; i + band <= rows.length; i += 1) {
    const [above, below] = [mean(i - band), mean(i)];
    if (!above || !below) continue;
    const contrast = Math.hypot(...above.map((value, c) => value - below[c]));
    if (contrast > best.contrast) best = { contrast, depth: 0.62 + i * step };
  }
  return best.depth;
}

/**
 * Follows changes slowly, because a body does not change its width. It only
 * looks different when it turns, and then the old outline says nothing.
 */
export function smoothSilhouette(
  previous: Silhouette | null,
  next: Silhouette,
  /** How much a new outline counts, from 0 to 1. */
  weight = 0.25,
): Silhouette {
  if (!previous) return next;
  const turned = Math.abs(next.lean - previous.lean);
  const speed = Math.min(weight + turned * 2, 1);
  const follow = (from: number | null, to: number | null) =>
    from === null ? to : to === null ? from : from + (to - from) * speed;
  const followAll = <T extends (number | null)[]>(from: T, to: T) =>
    from.map((value, i) => follow(value, to[i])) as T;
  return {
    lean: previous.lean + (next.lean - previous.lean) * speed,
    halves: {
      left: followAll(previous.halves.left, next.halves.left),
      right: followAll(previous.halves.right, next.halves.right),
    },
    shoulders: followAll(previous.shoulders, next.shoulders),
    collar: follow(previous.collar, next.collar),
    hem: follow(previous.hem, next.hem),
    neck: followAll(previous.neck, next.neck),
    arms: followAll(previous.arms, next.arms),
    sleeves: followAll(previous.sleeves, next.sleeves),
  };
}

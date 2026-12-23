import type { Point, Pose } from "@/lib/live-try-on/pose";
import { MASK_SIZE, type PersonMask } from "@/lib/live-try-on/person-mask";
import { readArm, readFrame, type Side } from "@/lib/live-try-on/shape";

/** What the mask says about the body, in shoulder joint distances. */
export type Silhouette = {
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
  /** From the middle to the left and right side of the neck. */
  neck: [number | null, number | null];
  /**
   * Where short sleeves end on the left and right upper arm, from 0 to 1. Null
   * stands for long sleeves.
   */
  sleeves: [number | null, number | null];
};

/** Shares of the way from the shoulders to the hips. */
export const SILHOUETTE_ROWS = [0.3, 0.65, 1] as const;
/** Halfway between neck and arm, in shoulder joint distances. */
export const SHOULDER_AT = 0.36;
const FACE = 0;
const SKIN = 1;
const CLOTHES = 2;

export function readSilhouette(mask: PersonMask, pose: Pose): Silhouette {
  const frame = readFrame(pose);
  const { at, width, torso, top, across, down } = frame;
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
    if (!isBody(0)) return null;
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
    if (!isBare(0)) return null;
    let out = 0;
    while (out < width * 0.4 && isBare(out)) out += step;
    return out / width;
  };
  const neck: Silhouette["neck"] = [neckSide(1), neckSide(-1)];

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
  return { halves, shoulders, collar, neck, sleeves };
}

/** Follows changes slowly, because a body does not change its width. */
export function smoothSilhouette(
  previous: Silhouette | null,
  next: Silhouette,
): Silhouette {
  if (!previous) return next;
  const follow = (from: number | null, to: number | null) =>
    from === null ? to : to === null ? from : from + (to - from) * 0.25;
  const followAll = <T extends (number | null)[]>(from: T, to: T) =>
    from.map((value, i) => follow(value, to[i])) as T;
  return {
    halves: {
      left: followAll(previous.halves.left, next.halves.left),
      right: followAll(previous.halves.right, next.halves.right),
    },
    shoulders: followAll(previous.shoulders, next.shoulders),
    collar: follow(previous.collar, next.collar),
    neck: followAll(previous.neck, next.neck),
    sleeves: followAll(previous.sleeves, next.sleeves),
  };
}

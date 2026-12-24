import {
  followBody,
  MASK_SIZE,
  type PersonMask,
} from "@/lib/live-try-on/person-mask";
import {
  distance,
  type JointName,
  type Point,
  type Pose,
} from "@/lib/live-try-on/pose";
import { add, direction, isVisible, readFrame } from "@/lib/live-try-on/shape";

/** How far elbow and wrist are beside the arm in the picture, in pixels. */
export type ArmShift = { elbow: Point; wrist: Point };
export type ArmShifts = Record<"left" | "right", ArmShift>;

const names = {
  left: ["leftShoulder", "leftElbow", "leftWrist", "leftHand"],
  right: ["rightShoulder", "rightElbow", "rightWrist", "rightHand"],
} as const satisfies Record<string, readonly JointName[]>;
const sides = ["left", "right"] as const;

const none: Point = { x: 0, y: 0 };
const scaled = ({ x, y }: Point, by: number): Point => ({
  x: x * by,
  y: y * by,
});
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const sideOf = ({ x, y }: Point): Point => ({ x: -y, y: x });
const at = (from: Point, to: Point, share: number) =>
  add(from, { x: to.x - from.x, y: to.y - from.y }, share);

/**
 * How far the middle of an arm is beside a point. Null when the arm is not
 * free on both sides there, as in front of the body.
 */
function besideArm(
  { crop, pixels }: PersonMask,
  point: Point,
  across: Point,
  width: number,
) {
  const isPerson = (out: number) => {
    const { x, y } = add(point, across, out);
    const column = Math.floor(((x - crop.x) / crop.side) * MASK_SIZE);
    const row = Math.floor(((y - crop.y) / crop.side) * MASK_SIZE);
    if (column < 0 || row < 0 || column >= MASK_SIZE || row >= MASK_SIZE) {
      return true;
    }
    return pixels[(row * MASK_SIZE + column) * 4 + 3] > 128;
  };
  const reach = width * 0.34;
  const step = Math.max(crop.side / MASK_SIZE, 0.5);
  let best: number | null = null;
  let start: number | null = null;
  let wasPerson = true;
  for (let out = -reach; out <= reach; out += step) {
    const person = isPerson(out);
    if (person && !wasPerson) start = out;
    if (!person && wasPerson && start !== null) {
      const thick = out - start;
      const middle = (out + start) / 2;
      if (
        thick > width * 0.07 &&
        thick < width * 0.46 &&
        (best === null || Math.abs(middle) < Math.abs(best))
      ) {
        best = middle;
      }
      start = null;
    }
    wasPerson = person;
  }
  return best;
}

/**
 * The model guesses where elbows and wrists are, and is often late when an arm
 * moves quickly. The outline of the person shows where the arm really is.
 */
export function readArmShifts(mask: PersonMask, pose: Pose): ArmShifts {
  const { width } = readFrame(pose);
  const read = (side: "left" | "right"): ArmShift => {
    const [shoulder, elbow, wrist] = names[side].map((name) => pose[name]);
    if (!isVisible(elbow, wrist)) return { elbow: none, wrist: none };
    const upper = direction(shoulder, elbow);
    const lower = direction(elbow, wrist);
    const byUpper = sideOf(upper);
    const byLower = sideOf(lower);
    const isShort = (a: Point, b: Point) => distance(a, b) < width * 0.35;
    const middle = isShort(shoulder, elbow)
      ? null
      : besideArm(mask, at(shoulder, elbow, 0.7), byUpper, width);
    const [near, end] = isShort(elbow, wrist)
      ? [null, null]
      : [0.35, 0.85].map((share) =>
          besideArm(mask, at(elbow, wrist, share), byLower, width),
        );
    // The same line, continued to the elbow and to the wrist.
    const slope = near !== null && end !== null ? (end - near) / 0.5 : 0;
    const some = near ?? end;
    const atElbow =
      some === null ? null : near === null ? some : near - slope * 0.35;
    const atWrist =
      some === null ? null : end === null ? some : end + slope * 0.15;
    const fromUpper = middle === null ? null : middle / 0.7;

    let shift = none;
    const bent = upper.x * lower.y - upper.y * lower.x;
    if (fromUpper !== null && atElbow !== null && Math.abs(bent) > 0.5) {
      // Two lines that meet at the elbow.
      shift = add(
        scaled(byUpper, fromUpper),
        upper,
        (atElbow - fromUpper * dot(byUpper, byLower)) / dot(upper, byLower),
      );
    } else if (atElbow !== null) {
      shift = scaled(
        byLower,
        fromUpper === null ? atElbow : (atElbow + fromUpper) / 2,
      );
    } else if (fromUpper !== null) {
      shift = scaled(byUpper, fromUpper);
    }
    const limit = (value: Point) => {
      const length = Math.hypot(value.x, value.y);
      const most = width * 0.24;
      return length > most ? scaled(value, most / length) : value;
    };
    return {
      elbow: limit(shift),
      wrist: limit(
        atWrist === null
          ? none
          : add(scaled(byLower, atWrist), lower, dot(shift, lower)),
      ),
    };
  };
  return { left: read("left"), right: read("right") };
}

/** Goes most of the way at once, but does not repeat every small mistake. */
export function smoothShifts(from: ArmShifts | null, to: ArmShifts): ArmShifts {
  if (!from) return to;
  const mix = (a: Point, b: Point) => at(a, b, 0.65);
  const [left, right] = sides.map((side) => ({
    elbow: mix(from[side].elbow, to[side].elbow),
    wrist: mix(from[side].wrist, to[side].wrist),
  }));
  return { left, right };
}

export function shiftArms(pose: Pose, shifts: ArmShifts): Pose {
  const shifted = { ...pose };
  for (const side of sides) {
    const [, elbow, wrist, hand] = names[side];
    const { elbow: byElbow, wrist: byWrist } = shifts[side];
    shifted[elbow] = { ...pose[elbow], ...add(pose[elbow], byElbow) };
    shifted[wrist] = { ...pose[wrist], ...add(pose[wrist], byWrist) };
    shifted[hand] = { ...pose[hand], ...add(pose[hand], byWrist) };
  }
  return shifted;
}

const HEAD = 0;
const SKIN = 1;
const CLOTHES = 2;
const PERSON = 3;
/** Arms that moved less than this many pixels of the mask stay as they are. */
const STILL = 1.5;

/**
 * An older mask, moved to where the person is now: with the body, and each
 * part of the arms on its own. Without this, a moving hand would leave a hole
 * in the garment where it was before.
 */
export function moveMask(mask: PersonMask, from: Pose, to: Pose): PersonMask {
  const [before, now] = [readFrame(from), readFrame(to)];
  const crop = followBody(mask.crop, before, now);
  const inMask = (point: Point, { x, y, side }: typeof crop): Point => ({
    x: ((point.x - x) / side) * MASK_SIZE,
    y: ((point.y - y) / side) * MASK_SIZE,
  });
  const unit = (now.width / crop.side) * MASK_SIZE;
  const partsOf = (pose: Pose, place: typeof crop) =>
    sides.flatMap((side) => {
      const [shoulder, elbow, wrist, hand] = names[side].map((name) =>
        inMask(pose[name], place),
      );
      const tip = add(hand, direction(wrist, hand), unit * 0.18);
      return [
        [shoulder, elbow],
        [elbow, wrist],
        [wrist, tip],
      ] as const;
    });
  const old = partsOf(from, mask.crop);
  const moved = partsOf(to, crop);
  const isMoving = old.map(([a, b], i) => {
    const [c, d] = moved[i];
    return Math.max(distance(a, c), distance(b, d)) > STILL;
  });
  if (!isMoving.includes(true)) return { ...mask, crop };

  const pixels = mask.pixels.slice();
  const reach = unit * 0.2;
  const sleeve = unit * 0.13;
  /** Visits the pixels around a line, with their place along and beside it. */
  const around = (
    [a, b]: readonly [Point, Point],
    visit: (
      index: number,
      along: number,
      away: number,
      x: number,
      y: number,
    ) => void,
  ) => {
    const way = direction(a, b);
    const length = distance(a, b) || 1;
    const clamp = (value: number) =>
      Math.min(Math.max(Math.round(value), 0), MASK_SIZE - 1);
    const [left, right] = [
      clamp(Math.min(a.x, b.x) - reach),
      clamp(Math.max(a.x, b.x) + reach),
    ];
    const [top, bottom] = [
      clamp(Math.min(a.y, b.y) - reach),
      clamp(Math.max(a.y, b.y) + reach),
    ];
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        const [dx, dy] = [x - a.x, y - a.y];
        const along = dx * way.x + dy * way.y;
        const away = dy * way.x - dx * way.y;
        const beyond = Math.max(-along, along - length, 0);
        if (Math.hypot(away, beyond) > reach) continue;
        visit((y * MASK_SIZE + x) * 4, along / length, away, x, y);
      }
    }
  };

  // Where an arm was, there is now the body or what is behind the person.
  const top = inMask(now.top, crop);
  const { across, down } = now;
  const long = (now.torso / crop.side) * MASK_SIZE;
  const isBody = (x: number, y: number) => {
    const point = { x: x - top.x, y: y - top.y };
    const below = dot(point, down);
    return (
      below > 0 &&
      below < long * 1.05 &&
      Math.abs(dot(point, across)) < unit * 0.5
    );
  };
  old.forEach((line, i) => {
    if (!isMoving[i]) return;
    around(line, (index, along, away, x, y) => {
      if (pixels[index + HEAD] > 128) return;
      const body = isBody(x, y);
      // Next to the arm is something else, which stays.
      if (!body && Math.abs(away) > sleeve && pixels[index + SKIN] < 128) {
        return;
      }
      pixels[index + SKIN] = 0;
      pixels[index + CLOTHES] = body ? 255 : 0;
      pixels[index + PERSON] = body ? 255 : 0;
    });
  });
  moved.forEach((line, i) => {
    if (!isMoving[i]) return;
    const [a, b] = old[i];
    const way = direction(a, b);
    const length = distance(a, b);
    around(line, (index, along, away) => {
      const x = Math.round(a.x + way.x * along * length - way.y * away);
      const y = Math.round(a.y + way.y * along * length + way.x * away);
      if (x < 0 || y < 0 || x >= MASK_SIZE || y >= MASK_SIZE) return;
      const source = (y * MASK_SIZE + x) * 4;
      if (mask.pixels[source + HEAD] > 128 || pixels[index + HEAD] > 128) {
        return;
      }
      const isSkin = mask.pixels[source + SKIN] > 100;
      const isSleeve =
        mask.pixels[source + CLOTHES] > 100 && Math.abs(away) < sleeve;
      if (!isSkin && !isSleeve) return;
      for (let channel = 0; channel < 4; channel += 1) {
        pixels[index + channel] = mask.pixels[source + channel];
      }
    });
  });
  return { ...mask, crop, pixels };
}

/** Where the model is wrong, skin counts up to this many times further away. */
const FURTHER = 1.9;

/**
 * Marks the skin of arms and hands. The model can be wrong about an elbow. When
 * there is no skin where a forearm should be, this looks around it, and goes on
 * as far as the skin is connected. Otherwise a bare belly would count as well.
 */
export function armSkin(
  { crop, pixels }: PersonMask,
  arms: { from: Point; to: Point; skin: number }[],
): Uint8Array {
  const marks = new Uint8Array(MASK_SIZE * MASK_SIZE);
  const scale = MASK_SIZE / crop.side;
  const isInside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < MASK_SIZE && y < MASK_SIZE;
  const isSkin = (x: number, y: number) =>
    pixels[(y * MASK_SIZE + x) * 4 + SKIN] > 130;

  const lines = arms.map(({ from, to, skin }, i) => {
    const way = direction(from, to);
    const x = (from.x - crop.x) * scale;
    const y = (from.y - crop.y) * scale;
    const length = distance(from, to) * scale;
    // Skin before the beginning of an arm is under the garment.
    const before = arms[i - 1]?.to;
    const isFirst = !before || before.x !== from.x || before.y !== from.y;
    const found = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85].filter((share) => {
      const column = Math.round(x + way.x * length * share);
      const row = Math.round(y + way.y * length * share);
      return isInside(column, row) && isSkin(column, row);
    });
    const isWrong = !isFirst && found.length < 4;
    const reach = skin * scale;
    return { x, y, way, length, isFirst, reach, most: isWrong ? FURTHER : 1 };
  });
  const isNear = (x: number, y: number) =>
    lines.some((line) => {
      const [dx, dy] = [x - line.x, y - line.y];
      const along = dx * line.way.x + dy * line.way.y;
      if (line.isFirst && along < 0) return false;
      const beyond = Math.max(-along, along - line.length, 0);
      const away = dy * line.way.x - dx * line.way.y;
      return Math.hypot(away, beyond) < line.reach * line.most;
    });

  const waiting: number[] = [];
  const visit = (x: number, y: number) => {
    if (!isInside(x, y)) return;
    const index = y * MASK_SIZE + x;
    if (marks[index] || !isSkin(x, y) || !isNear(x, y)) return;
    marks[index] = 255;
    waiting.push(index);
  };
  for (const { x, y, way, length, reach, most } of lines) {
    if (most === 1) continue;
    for (let along = 0; along <= length; along += 2) {
      for (let away = -reach; away <= reach; away += 2) {
        visit(
          Math.round(x + way.x * along - way.y * away),
          Math.round(y + way.y * along + way.x * away),
        );
      }
    }
  }
  while (waiting.length > 0) {
    const index = waiting.pop()!;
    const x = index % MASK_SIZE;
    const y = (index - x) / MASK_SIZE;
    visit(x + 1, y);
    visit(x - 1, y);
    visit(x, y + 1);
    visit(x, y - 1);
  }
  return marks;
}

import {
  drawnLength,
  drawnWidth,
  type LiveBody,
  type LiveCategory,
  type LiveGarment,
} from "@/lib/live-try-on/fit";
import type {
  GarmentPhoto,
  GarmentPhotoName,
} from "@/lib/live-try-on/garments";
import { distance, type Point, type Pose } from "@/lib/live-try-on/pose";
import {
  add,
  between,
  direction,
  isInFront,
  isSeated,
  isVisible,
  readArm,
  readFrame,
  type Side,
} from "@/lib/live-try-on/shape";
import type { Silhouette } from "@/lib/live-try-on/silhouette";

/** Which picture shows this kind of garment. */
export function photoFor(
  category: LiveCategory,
  name: string,
): GarmentPhotoName {
  switch (category) {
    case "tshirts":
      return "tee";
    case "shirts":
      return "shirt";
    case "knitwear":
      return /\bhood(ie|ed)\b/i.test(name) ? "hoodie" : "sweater";
    case "outerwear":
      return "coat";
    case "dresses":
      return "dress";
    case "trousers":
      return "trousers";
  }
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const minus = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const nameOf = (side: Side) => (side === 1 ? "left" : "right");
/** Where the legs of trousers part, when 1 is at the hips. */
const CROTCH = 1.4;

/** Place on a bone: how far along it, and how far away from it. */
function onBone(point: Point, from: Point, to: Point) {
  const line = direction(from, to);
  const d = minus(point, from);
  return {
    along: dot(d, line) / (distance(from, to) || 1),
    away: d.y * line.x - d.x * line.y,
  };
}

/**
 * How far around this point of the garment old clothes are its business, from
 * 0 to 1. This ends slowly where other clothes begin: at the hem of a top, at
 * the cuffs, and above trousers.
 */
export function careAround(photo: GarmentPhoto, point: Point, side?: Side) {
  const { limbs, sleeves, limbEnd } = photo;
  const belowTop =
    photo.topY === null
      ? 1
      : smooth(photo.topY + 0.01, photo.topY + 0.05, point.y);
  if (!side || !limbs) {
    if (sleeves === "legs") return belowTop;
    const aboveHem = 1 - smooth(photo.hemY - 0.22, photo.hemY - 0.06, point.y);
    if (sleeves !== "none") return aboveHem;
    // Next to a dress without sleeves, the shoulders of a top stay visible.
    const armpit =
      photo.shoulders.left.y +
      (photo.hips.left.y - photo.shoulders.left.y) * 0.3;
    return aboveHem * smooth(armpit - 0.02, armpit + 0.06, point.y);
  }
  const [start, bend, tip] = limbs[nameOf(side)];
  const { along } =
    sleeves === "short" ? onBone(point, start, bend) : onBone(point, bend, tip);
  if (sleeves === "legs") {
    return belowTop * (1 - smooth(limbEnd - 0.1, limbEnd, along));
  }
  const cuff = 1 - smooth(limbEnd - 0.16, limbEnd - 0.02, along);
  // Hands rest on legs, whose trousers are not part of a sleeve.
  return sleeves === "long" && along > 0 ? cuff * 0.45 : cuff;
}

export type PhotoFit = {
  /** Moves a point of the garment picture to its place on the person. */
  body: (point: Point) => Point;
  sleeve: (point: Point, side: Side) => Point;
  /** Camera pixels per picture width, for sharp edges and shadows. */
  scale: number;
  /** Where a top over trousers ends, in shoulder widths below the chest. */
  topEnds: number | null;
};

export function fitPhoto(
  photo: GarmentPhoto,
  pose: Pose,
  garment: LiveGarment,
  body: LiveBody,
  seen: Silhouette | null = null,
): PhotoFit {
  // The body in the garment picture.
  const { shoulders, hips: fromHipJoints, limbs } = photo;
  const isTrousers = photo.sleeves === "legs";
  const from = between(shoulders.left, shoulders.right);
  const fromHips = between(fromHipJoints.left, fromHipJoints.right);
  const fromAcross = direction(shoulders.right, shoulders.left);
  const fromDown: Point = { x: -fromAcross.y, y: fromAcross.x };
  const fromWidth = distance(shoulders.left, shoulders.right);
  const fromTorso = distance(from, fromHips);
  const topDepth = photo.topY === null ? 0 : (photo.topY - from.y) / fromTorso;

  // The body of the visitor.
  const frame = readFrame(pose);
  const { top, width, torso, across, down } = frame;
  const scale = width / fromWidth;
  const { leftHip, rightHip } = pose;
  const hipsAcross =
    isVisible(leftHip, rightHip) && distance(leftHip, rightHip) > width * 0.3
      ? direction(rightHip, leftHip)
      : across;

  // 1.1 is a regular fit, which is how the garments were photographed.
  const room = clamp(drawnWidth(garment, body) / 1.1, 0.88, 1.36);
  const longest = isSeated(pose, frame) ? 1.12 / photo.hemDepth : Infinity;
  // Garments are measured from the neck, which is higher than the joints.
  const wanted = isTrousers
    ? 1
    : drawnLength(garment, body, width / torso) / (photo.hemDepth + 0.13);
  // A top that is only a little shorter than the one underneath covers it.
  const oldHem = seen?.hem ?? 0;
  const toCover =
    photo.hemDepth < 1.25 && oldHem > 1
      ? clamp((oldHem + 0.04) / photo.hemDepth, 1, 1.24)
      : 0;
  const length = Math.min(Math.max(wanted, toCover), longest);
  /** Clothes are at least as wide as what the visitor is wearing. */
  const widths = (side: "left" | "right") => {
    const [chest, waist, hips] = photo.halves[side].map((half, i) => {
      const seenHalf = seen?.halves[side][i];
      const needed = seenHalf
        ? clamp((seenHalf + 0.02) / half, 0.92, isTrousers ? 1.1 : 1.28)
        : 1;
      return Math.max(needed, 0.9 * room) * (1 + (room - 1) * 0.75);
    });
    // Hands often hide the hips, which are not much narrower than the waist.
    const low = Math.max(hips, waist * 0.98);
    return (depth: number) => {
      if (depth <= 0) return 1;
      if (depth < 0.3) return 1 + (chest - 1) * smooth(0, 0.3, depth);
      if (depth < 0.65)
        return chest + (waist - chest) * smooth(0.3, 0.65, depth);
      return waist + (low - waist) * smooth(0.65, 1, depth);
    };
  };
  const widthLeft = widths("left");
  const widthRight = widths("right");
  /** The garment rests on the shoulders, whether they are high or sloping. */
  const [raiseLeft, raiseRight] = (["left", "right"] as const).map(
    (side, i) => {
      const seenHeight = seen?.shoulders[i];
      const height = photo.shoulderHeight;
      return seenHeight && height
        ? clamp(seenHeight + 0.01 - height[side], -0.06, 0.12)
        : 0;
    },
  );
  // A higher collar underneath would show, so the new one rises to it.
  const collar =
    photo.closedNeck && photo.collarY !== null
      ? (photo.collarY - from.y) / fromWidth
      : null;
  const lift =
    collar !== null && typeof seen?.collar === "number"
      ? clamp(collar - seen.collar + 0.015, 0, 0.12)
      : 0;
  const neckRoom = [0, 1].map((i) =>
    photo.closedNeck
      ? clamp((seen?.neck[i] ?? photo.neck) / photo.neck + 0.03, 0.65, 1.15)
      : 1,
  );
  // Turned a little, the middle of the chest moves to that side.
  const turn = clamp(
    (pose.leftShoulder.z - pose.rightShoulder.z) / width,
    -0.7,
    0.7,
  );

  // Trousers begin under the hem of the top, wherever that is.
  const newTop = clamp(oldHem ? oldHem - 0.15 : 0.94, 0.5, 1.1);

  const fitBody = (point: Point): Point => {
    const d = minus(point, from);
    let depth = dot(d, fromDown) / fromTorso;
    if (isTrousers && depth < CROTCH) {
      const share = (depth - topDepth) / (CROTCH - topDepth);
      depth = newTop + share * (CROTCH - newTop);
    }
    let sideways = dot(d, fromAcross) / fromWidth;
    const inner = 1 - Math.min(Math.abs(sideways) / 0.55, 1) ** 2;
    sideways += turn * 0.16 * inner * smooth(-0.1, 0.25, depth);
    // The collar lies against the neck.
    const beside = Math.abs(sideways);
    const closest = neckRoom[sideways > 0 ? 0 : 1];
    if (beside < 0.5) {
      const closer =
        beside < photo.neck
          ? beside * closest
          : 0.5 -
            ((0.5 - beside) * (0.5 - photo.neck * closest)) /
              (0.5 - photo.neck);
      sideways *=
        1 +
        (closer / Math.max(beside, 0.001) - 1) * (1 - smooth(0, 0.3, depth));
    }
    let below: number;
    if (depth < 0) {
      below = depth * fromTorso * scale;
    } else {
      const near = depth * fromTorso * scale;
      const far = depth * torso * (1 + (length - 1) * smooth(0.15, 1, depth));
      below = near + (far - near) * smooth(0, 0.35, depth);
    }
    // Fades out towards the neck, the arms and the chest.
    below -=
      width *
      (sideways > 0 ? raiseLeft : raiseRight) *
      smooth(0.1, 0.3, Math.abs(sideways)) *
      (1 - smooth(0.5, 0.75, Math.abs(sideways))) *
      (1 - smooth(-0.02, 0.22, depth));
    below -=
      lift *
      width *
      Math.max(1 - (sideways / 0.26) ** 2, 0) *
      (1 - smooth(0.05, 0.4, depth));
    const axis = direction(
      { x: 0, y: 0 },
      add(across, minus(hipsAcross, across), smooth(0.2, 1, depth)),
    );
    return add(
      add(top, down, below),
      axis,
      sideways * width * (sideways > 0 ? widthLeft : widthRight)(depth),
    );
  };

  const limb = (side: Side) => {
    if (!limbs) return fitBody;
    const [root, middle, tip] = limbs[nameOf(side)];
    const real = isTrousers ? readLeg(pose, side) : readArm(pose, frame, side);
    const start = fitBody(root);
    const upper = direction(start, real.bend);
    const upperReach = Math.max(
      distance(start, real.bend),
      distance(root, middle) * scale * 0.35,
    );
    const bend = add(start, upper, upperReach);
    const lower = direction(bend, real.end);
    const lowerReach = Math.max(
      distance(bend, real.end),
      distance(middle, tip) * scale * 0.3,
    );
    const seenArm = seen?.arms[side === 1 ? 0 : 1];
    const armHalf = photo.limbHalf?.[nameOf(side)];
    // Legs are as wide as the seat that they come from.
    const thick = isTrousers
      ? scale * (side === 1 ? widthLeft : widthRight)(1)
      : scale * (0.96 + (room - 1) * 0.7);
    // Nor is a sleeve narrower than the arm inside it, which counts most at
    // the upper arm. Further down, a bent elbow would look inflated.
    const fuller =
      seenArm && armHalf ? clamp((seenArm + 0.02) / armHalf, 1, 1.4) : 1;
    const thickAt = (alongUpper: number) =>
      thick * (1 + (fuller - 1) * (1 - 0.75 * smooth(0.45, 1, alongUpper)));

    /** The same place on the visitor's bone. */
    const place = (
      { along, away }: { along: number; away: number },
      base: Point,
      way: Point,
      reach: number,
      width: number,
    ): Point => ({
      x: base.x + way.x * along * reach - way.y * away * width,
      y: base.y + way.y * along * reach + way.x * away * width,
    });
    // A short sleeve reaches at least as far as the one underneath.
    const isShort = photo.sleeves === "short";
    const oldSleeve = seen?.sleeves[side === 1 ? 0 : 1];
    const longer =
      isShort && oldSleeve
        ? clamp((oldSleeve + 0.03) / photo.limbEnd, 1, 1.4)
        : 1;
    // Cloth turns with an arm at once, but trousers share one seat.
    const [holds, turns] = isTrousers ? [0.1, 0.75] : [-0.15, 0.42];
    return (point: Point): Point => {
      const first = onBone(point, root, middle);
      if (first.along > 0) first.along *= longer;
      const second = onBone(point, middle, tip);
      const onLimb = between(
        place(first, start, upper, upperReach, thickAt(first.along)),
        place(second, bend, lower, lowerReach, thickAt(1)),
        isShort ? 0 : smooth(-0.22, 0.22, second.along),
      );
      return between(fitBody(point), onLimb, smooth(holds, turns, first.along));
    };
  };
  const left = limb(1);
  const right = limb(-1);
  return {
    body: fitBody,
    sleeve: (point, side) => (side === 1 ? left : right)(point),
    scale,
    topEnds: isTrousers && oldHem ? ((oldHem - 0.07) * torso) / width : null,
  };
}

/** Knee and ankle, which is assumed below the knee when it is not visible. */
function readLeg(pose: Pose, side: Side) {
  const [hip, knee, ankle] =
    side === 1
      ? [pose.leftHip, pose.leftKnee, pose.leftAnkle]
      : [pose.rightHip, pose.rightKnee, pose.rightAnkle];
  const end = isVisible(ankle)
    ? ankle
    : add(knee, direction(hip, knee), distance(hip, knee) * 0.92);
  return { bend: knee, end };
}

export type ArmPart = {
  from: Point;
  to: Point;
  /**
   * Skin inside this distance lies in front of the garment. Behind the back
   * the camera sees no skin, so nothing else has to be known.
   */
  skin: number;
  /** So do long sleeves underneath, when the garment has short ones. */
  sleeve: number;
  /** Sleeves underneath stay visible, but only in front of the body on top. */
  isInFront: boolean;
};

/** Arms and hands, which can cover the garment. */
export function armParts(
  photo: GarmentPhoto,
  pose: Pose,
  seen: Silhouette | null = null,
): ArmPart[] {
  const frame = readFrame(pose);
  const { width } = frame;
  return ([1, -1] as const).flatMap((side) => {
    const arm = readArm(pose, frame, side);
    const { shoulder, bend, end, wrist, hand } = arm;
    const front = { isInFront: isInFront(pose, arm) };
    const tip = add(hand, direction(wrist, hand), width * 0.16);
    if (photo.sleeves === "long") {
      return [
        { from: wrist, to: tip, skin: width * 0.24, sleeve: 0, ...front },
      ];
    }
    // With short sleeves underneath, clothes next to the arm are the old top.
    const hasShort = typeof seen?.sleeves[side === 1 ? 0 : 1] === "number";
    const long = hasShort ? 0 : width;
    const isBare = photo.sleeves === "none";
    return [
      {
        from: between(shoulder, bend, isBare ? 0.05 : 0.5),
        to: bend,
        skin: width * 0.17,
        // Next to a garment without sleeves, the old ones stay visible.
        sleeve: isBare
          ? seen?.sleeves[side === 1 ? 0 : 1] === 0
            ? 0
            : width * 0.2
          : long * 0.1,
        ...front,
      },
      {
        from: bend,
        to: end,
        skin: width * 0.17,
        sleeve: long * (isBare ? 0.12 : 0.095),
        ...front,
      },
      { from: end, to: tip, skin: width * 0.22, sleeve: 0, ...front },
    ];
  });
}

/**
 * Upper legs, so that trousers are not mistaken for an old top. Trousers and
 * long garments cover the old ones, except on the lap of a seated person.
 */
export function upperLegs(photo: GarmentPhoto, pose: Pose): [Point, Point][] {
  const { leftHip, rightHip, leftKnee, rightKnee } = pose;
  const frame = readFrame(pose);
  if (!isVisible(leftHip, rightHip) || photo.sleeves === "legs") return [];
  if (photo.hemDepth > 1.25 && !isSeated(pose, frame)) return [];
  const { down, torso } = frame;
  return [
    [leftHip, leftKnee],
    [rightHip, rightKnee],
  ].map(([hip, knee]) => {
    const end = isVisible(knee) ? knee : add(hip, down, torso);
    return [between(hip, end, 0.12), end];
  });
}

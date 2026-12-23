import {
  drawnLength,
  drawnWidth,
  usualLengths,
  type LiveBody,
  type LiveCategory,
  type LiveGarment,
} from "@/lib/live-try-on/fit";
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

/**
 * A garment that was photographed on a person. The joints of that person are
 * known, so the garment can move from their body to the visitor's. Positions
 * are shares of the picture.
 */
export type GarmentPhoto = {
  src: string;
  joints: Record<
    | "leftShoulder"
    | "rightShoulder"
    | "leftElbow"
    | "rightElbow"
    | "leftWrist"
    | "rightWrist"
    | "leftHip"
    | "rightHip",
    Point
  >;
  /** Lowest line of the body part. */
  hemY: number;
  /** Lowest point of the neck opening. */
  collarY: number;
  /** Half the width of the neck opening, in shoulder joint distances. */
  neck: number;
  /** Half widths at chest, waist and hips, in shoulder joint distances. */
  halves: Record<"left" | "right", [number, number, number]>;
  /** Height of the shoulders above the joints, see Silhouette. */
  shoulders: Record<"left" | "right", number>;
  longSleeves: boolean;
  /** Where the sleeve ends on its bone: upper arm when short, else forearm. */
  sleeveEnd: number;
  /** Brightness of the inside behind the neck, where 1 is the outside. */
  inside: number;
};

export const garmentPhotos = {
  tee: {
    src: "/garments/tee-3.webp",
    joints: {
      leftShoulder: { x: 0.7858, y: 0.1471 },
      rightShoulder: { x: 0.2782, y: 0.1522 },
      leftElbow: { x: 0.8376, y: 0.546 },
      rightElbow: { x: 0.224, y: 0.5521 },
      leftWrist: { x: 0.8499, y: 0.9284 },
      rightWrist: { x: 0.2174, y: 0.9431 },
      leftHip: { x: 0.6754, y: 0.9098 },
      rightHip: { x: 0.3964, y: 0.9123 },
    },
    hemY: 0.985,
    collarY: 0.1312,
    neck: 0.245,
    halves: { left: [0.41, 0.451, 0.466], right: [0.483, 0.477, 0.51] },
    shoulders: { left: 0.184, right: 0.182 },
    longSleeves: false,
    sleeveEnd: 0.66,
    inside: 0.5,
  },
  hoodie: {
    src: "/garments/hoodie-4.webp",
    joints: {
      leftShoulder: { x: 0.7287, y: 0.3104 },
      rightShoulder: { x: 0.2767, y: 0.2876 },
      leftElbow: { x: 0.7583, y: 0.6726 },
      rightElbow: { x: 0.1994, y: 0.6315 },
      leftWrist: { x: 0.7382, y: 0.9697 },
      rightWrist: { x: 0.2039, y: 0.9229 },
      leftHip: { x: 0.6031, y: 0.9283 },
      rightHip: { x: 0.3586, y: 0.9105 },
    },
    hemY: 0.95,
    collarY: 0.243,
    neck: 0.2,
    halves: { left: [0.486, 0.5, 0.5], right: [0.516, 0.492, 0.48] },
    shoulders: { left: 0.24, right: 0.24 },
    longSleeves: true,
    sleeveEnd: 1.02,
    inside: 0.2,
  },
} satisfies Record<string, GarmentPhoto>;

export type GarmentPhotoName = keyof typeof garmentPhotos;

/** Which picture shows this kind of garment. The others are drawn. */
export function photoFor(
  category: LiveCategory,
  name: string,
): GarmentPhotoName | null {
  if (category === "tshirts") return "tee";
  if (category === "knitwear" && /\bhood(ie|ed)\b/i.test(name)) return "hoodie";
  return null;
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const minus = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });

const upperJoints = (photo: GarmentPhoto, side: Side) =>
  side === 1
    ? [
        photo.joints.leftShoulder,
        photo.joints.leftElbow,
        photo.joints.leftWrist,
      ]
    : [
        photo.joints.rightShoulder,
        photo.joints.rightElbow,
        photo.joints.rightWrist,
      ];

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
 * 0 to 1. This ends slowly at the hem and the cuffs, because further down are
 * trousers and, below a short sleeve, a sleeve that stays.
 */
export function careAround(photo: GarmentPhoto, point: Point, side?: Side) {
  if (!side) return 1 - smooth(photo.hemY - 0.22, photo.hemY - 0.06, point.y);
  const [shoulder, elbow, wrist] = upperJoints(photo, side);
  const { along } = photo.longSleeves
    ? onBone(point, elbow, wrist)
    : onBone(point, shoulder, elbow);
  const cuff =
    1 - smooth(photo.sleeveEnd - 0.16, photo.sleeveEnd - 0.02, along);
  // Hands rest on legs, whose trousers are not part of a sleeve.
  return photo.longSleeves && along > 0 ? cuff * 0.45 : cuff;
}

export type PhotoFit = {
  /** Moves a point of the garment picture to its place on the person. */
  body: (point: Point) => Point;
  sleeve: (point: Point, side: Side) => Point;
  /** Camera pixels per picture width, for sharp edges and shadows. */
  scale: number;
};

export function fitPhoto(
  photo: GarmentPhoto,
  pose: Pose,
  garment: LiveGarment,
  body: LiveBody,
  seen: Silhouette | null = null,
): PhotoFit {
  // The body in the garment picture.
  const { joints } = photo;
  const from = between(joints.leftShoulder, joints.rightShoulder);
  const fromHips = between(joints.leftHip, joints.rightHip);
  const fromAcross = direction(joints.rightShoulder, joints.leftShoulder);
  const fromDown: Point = { x: -fromAcross.y, y: fromAcross.x };
  const fromWidth = distance(joints.leftShoulder, joints.rightShoulder);
  const fromTorso = distance(from, fromHips);
  const depthOf = (y: number) => (y - from.y) / fromTorso;
  const hem = depthOf(photo.hemY);
  const collar = ((photo.collarY - from.y) / fromWidth) as number;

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
  const longest = isSeated(pose, frame) ? 1.12 / hem : Infinity;
  const length = Math.min(
    drawnLength(garment, body, width / torso) / usualLengths[garment.category],
    longest,
  );
  /** Clothes are at least as wide as what the visitor is wearing. */
  const widths = (side: "left" | "right") => {
    const [chest, waist, hips] = photo.halves[side].map((half, i) => {
      const seenHalf = seen?.halves[side][i];
      const needed = seenHalf ? clamp((seenHalf + 0.02) / half, 0.92, 1.28) : 1;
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
      return seenHeight
        ? clamp(seenHeight + 0.01 - photo.shoulders[side], -0.06, 0.12)
        : 0;
    },
  );
  // A higher collar underneath would show, so the new one rises to it.
  const lift = clamp(collar - (seen?.collar ?? collar) + 0.015, 0, 0.12);
  const neckRoom = [0, 1].map((i) =>
    photo.longSleeves
      ? 1
      : clamp((seen?.neck[i] ?? photo.neck) / photo.neck + 0.03, 0.65, 1.15),
  );
  // Turned a little, the middle of the chest moves to that side.
  const turn = clamp(
    (pose.leftShoulder.z - pose.rightShoulder.z) / width,
    -0.7,
    0.7,
  );

  const fitBody = (point: Point): Point => {
    const d = minus(point, from);
    const depth = dot(d, fromDown) / fromTorso;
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

  const arm = (side: Side) => {
    const [shoulder, elbow, wrist] = upperJoints(photo, side);
    const real = readArm(pose, frame, side);
    const start = fitBody(shoulder);
    const upper = direction(start, real.bend);
    const upperReach = Math.max(
      distance(start, real.bend),
      distance(shoulder, elbow) * scale * 0.35,
    );
    const bend = add(start, upper, upperReach);
    const lower = direction(bend, real.end);
    const lowerReach = Math.max(
      distance(bend, real.end),
      distance(elbow, wrist) * scale * 0.3,
    );
    const thick = scale * (0.96 + (room - 1) * 0.7);

    /** The same place on the visitor's bone. */
    const place = (
      { along, away }: { along: number; away: number },
      base: Point,
      way: Point,
      reach: number,
    ): Point => ({
      x: base.x + way.x * along * reach - way.y * away * thick,
      y: base.y + way.y * along * reach + way.x * away * thick,
    });
    // A short sleeve reaches at least as far as the one underneath.
    const oldSleeve = seen?.sleeves[side === 1 ? 0 : 1];
    const longer =
      photo.longSleeves || !oldSleeve
        ? 1
        : clamp((oldSleeve + 0.03) / photo.sleeveEnd, 1, 1.4);
    return (point: Point): Point => {
      const first = onBone(point, shoulder, elbow);
      if (first.along > 0) first.along *= longer;
      const second = onBone(point, elbow, wrist);
      const onArm = between(
        place(first, start, upper, upperReach),
        place(second, bend, lower, lowerReach),
        photo.longSleeves ? smooth(-0.22, 0.22, second.along) : 0,
      );
      return between(fitBody(point), onArm, smooth(-0.15, 0.42, first.along));
    };
  };
  const left = arm(1);
  const right = arm(-1);
  return {
    body: fitBody,
    sleeve: (point, side) => (side === 1 ? left : right)(point),
    scale,
  };
}

export type ArmPart = {
  from: Point;
  to: Point;
  /** Skin inside this distance lies in front of the garment. */
  skin: number;
  /** So do long sleeves underneath, when the garment has short ones. */
  sleeve: number;
  /** False behind the back, where the garment covers the arm. */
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
    if (photo.longSleeves) {
      return [
        { from: wrist, to: tip, skin: width * 0.24, sleeve: 0, ...front },
      ];
    }
    // With short sleeves underneath, clothes next to the arm are the old top.
    const long =
      typeof seen?.sleeves[side === 1 ? 0 : 1] === "number" ? 0 : width;
    return [
      {
        from: between(shoulder, bend, 0.5),
        to: bend,
        skin: width * 0.17,
        sleeve: long * 0.1,
        ...front,
      },
      {
        from: bend,
        to: end,
        skin: width * 0.17,
        sleeve: long * 0.095,
        ...front,
      },
      { from: end, to: tip, skin: width * 0.22, sleeve: 0, ...front },
    ];
  });
}

/** Upper legs, so that trousers are not mistaken for an old top. */
export function upperLegs(pose: Pose): [Point, Point][] {
  const { leftHip, rightHip, leftKnee, rightKnee } = pose;
  if (!isVisible(leftHip, rightHip)) return [];
  const { down, torso } = readFrame(pose);
  return [
    [leftHip, leftKnee],
    [rightHip, rightKnee],
  ].map(([hip, knee]) => {
    const end = isVisible(knee) ? knee : add(hip, down, torso);
    return [between(hip, end, 0.12), end];
  });
}

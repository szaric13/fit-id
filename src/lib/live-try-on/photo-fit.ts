import {
  drawnLength,
  drawnWidth,
  type LiveBody,
  type LiveCategory,
  type LiveGarment,
} from "@/lib/live-try-on/fit";
import { distance, type Point, type Pose } from "@/lib/live-try-on/pose";
import {
  add,
  direction,
  isSeated,
  readArm,
  readFrame,
  type Side,
} from "@/lib/live-try-on/shape";

/**
 * Where things are in the picture of a garment, in shares of its width. The
 * left of the picture is the wearer's right.
 */
export type GarmentPhoto = {
  src: string;
  center: number;
  /** Half the width of the body part. */
  half: number;
  shoulderY: number;
  armpitY: number;
  hemY: number;
  /** Shoulder, elbow and end of the sleeve on the left of the picture. */
  arm: [Point, Point, Point];
  longSleeves: boolean;
  /** Extra width of a thick fabric. */
  thickness: number;
  /** Height above the shoulders, where 1 keeps the shape of the picture. */
  collar: number;
  /** How much higher the front of the collar sits than in the picture. */
  lift: number;
  /** Usual length compared with the category. */
  length: number;
};

export const garmentPhotos = {
  tee: {
    src: "/garments/tee-1.webp",
    center: 0.493,
    half: 0.294,
    shoulderY: 0.124,
    armpitY: 0.38,
    hemY: 0.914,
    arm: [
      { x: 0.255, y: 0.2 },
      { x: 0.08, y: 0.335 },
      { x: 0.0, y: 0.4 },
    ],
    longSleeves: false,
    thickness: 0,
    collar: 1,
    lift: 0.1,
    length: 1,
  },
  hoodie: {
    src: "/garments/hoodie-2.webp",
    center: 0.503,
    half: 0.258,
    shoulderY: 0.277,
    armpitY: 0.44,
    hemY: 0.9,
    arm: [
      { x: 0.25, y: 0.33 },
      { x: 0.17, y: 0.63 },
      { x: 0.147, y: 0.912 },
    ],
    longSleeves: true,
    thickness: 0.1,
    collar: 0.5,
    lift: 0.03,
    length: 1.06,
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

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
const mix = (a: Point, b: Point, share: number): Point => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
});

export type PhotoFit = {
  /** Moves a point of the garment picture to its place on the person. */
  body: (point: Point) => Point;
  sleeve: (point: Point, side: Side) => Point;
};

/**
 * Bends the picture of a garment around a pose. The body part follows
 * shoulders, chest and hips, and the sleeves turn with the arms like cloth
 * around a joint.
 */
export function fitPhoto(
  photo: GarmentPhoto,
  pose: Pose,
  garment: LiveGarment,
  body: LiveBody,
): PhotoFit {
  const frame = readFrame(pose);
  const { width, torso, hipWidth, at } = frame;
  const room = drawnWidth(garment, body) + photo.thickness;
  const longest = isSeated(pose, frame) ? 1.12 : Infinity;
  const length =
    torso *
    Math.min(drawnLength(garment, body, width / torso) * photo.length, longest);

  const chest = width * 0.6 * room;
  const waist = width * 0.555 * room;
  const hem = Math.max(hipWidth * 0.84 * Math.max(room, 1), waist);
  const shoulderAt = -width * 0.17;
  const armpitAt = width * (0.3 + (room - 1) * 0.35);
  const scale = chest / photo.half;

  const fitBody = ({ x, y }: Point) => {
    const sideways = (x - photo.center) / photo.half;
    if (y < photo.shoulderY) {
      const above = (y - photo.shoulderY) * scale * photo.collar;
      return at(sideways * chest, shoulderAt + above);
    }
    if (y < photo.armpitY) {
      const share = (y - photo.shoulderY) / (photo.armpitY - photo.shoulderY);
      const lift =
        width *
        photo.lift *
        (1 - smooth(0.2, 0.75, Math.abs(sideways))) *
        smooth(0, 0.25, share) *
        (1 - smooth(0.4, 1, share));
      return at(
        sideways * chest,
        shoulderAt + share * (armpitAt - shoulderAt) - lift,
      );
    }
    const share = (y - photo.armpitY) / (photo.hemY - photo.armpitY);
    const half =
      share < 0.45
        ? chest + (waist - chest) * smooth(0, 0.45, share)
        : waist + (hem - waist) * smooth(0.45, 1, share);
    return at(sideways * half, armpitAt + share * (length - armpitAt));
  };

  const arm = (side: Side) => {
    const flip = ({ x, y }: Point): Point =>
      side === -1 ? { x, y } : { x: 2 * photo.center - x, y };
    const [shoulder, elbow, end] = photo.arm.map(flip);
    const joints = readArm(pose, frame, side);
    const start = fitBody(shoulder);
    // Without this, sleeves would be as short as an arm that points forward.
    const upperReach = photo.longSleeves
      ? Math.max(distance(start, joints.bend), width * 0.3)
      : distance(shoulder, elbow) * scale * 1.1;
    const upper = direction(start, joints.bend);
    const bend = add(start, upper, upperReach);
    const lower = photo.longSleeves ? direction(bend, joints.end) : upper;
    const lowerReach = photo.longSleeves
      ? Math.max(distance(bend, joints.end) * 1.1, width * 0.15)
      : distance(elbow, end) * scale * 1.1;

    /** Along a bone and away from it, first in the picture, then on the arm. */
    const bone = (
      from: Point,
      to: Point,
      start: Point,
      way: Point,
      reach: number,
    ) => {
      const line = direction(from, to);
      const size = distance(from, to);
      return (point: Point) => {
        const dx = point.x - from.x;
        const dy = point.y - from.y;
        const along = (dx * line.x + dy * line.y) / size;
        const away =
          (dy * line.x - dx * line.y) *
          scale *
          (photo.longSleeves ? 1.06 : 0.86);
        const place = {
          x: start.x + way.x * along * reach - way.y * away,
          y: start.y + way.y * along * reach + way.x * away,
        };
        return { along, place };
      };
    };
    const first = bone(shoulder, elbow, start, upper, upperReach);
    const second = bone(elbow, end, bend, lower, lowerReach);
    return (point: Point) => {
      const a = first(point);
      const b = second(point);
      const onArm = mix(a.place, b.place, smooth(-0.22, 0.22, b.along));
      return mix(fitBody(point), onArm, smooth(-0.12, 0.38, a.along));
    };
  };
  const left = arm(1);
  const right = arm(-1);
  return {
    body: fitBody,
    sleeve: (point, side) => (side === 1 ? left : right)(point),
  };
}

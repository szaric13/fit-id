export type Point = { x: number; y: number };
export type Joint = Point & {
  /** Distance from the camera, smaller is closer. In image widths. */
  z: number;
  visibility: number;
};

/** Left and right are the person's own, as in the MediaPipe pose model. */
const jointIndexes = {
  leftEar: 7,
  rightEar: 8,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHand: 19,
  rightHand: 20,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
};

export type JointName = keyof typeof jointIndexes;
export type Pose = Record<JointName, Joint>;

const jointNames = Object.keys(jointIndexes) as JointName[];

const mapPose = (read: (name: JointName) => Joint) =>
  Object.fromEntries(jointNames.map((name) => [name, read(name)])) as Pose;

/** Turns the model's 0 to 1 coordinates into pixels of the picture. */
export function readPose(
  landmarks: Joint[],
  width: number,
  height: number,
): Pose {
  return mapPose((name) => {
    const { x, y, z, visibility } = landmarks[jointIndexes[name]];
    return { x: x * width, y: y * height, z: z * width, visibility };
  });
}

export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Calms the small tremble of the model, but follows real movement at once. */
export function smoothPose(previous: Pose | null, next: Pose): Pose {
  if (!previous) return next;
  const scale = Math.max(distance(next.leftShoulder, next.rightShoulder), 1);
  return mapPose((name) => {
    const from = previous[name];
    const to = next[name];
    const moved = distance(from, to) / scale;
    const follow = Math.min(0.3 + moved * 6, 1);
    const mix = (a: number, b: number) => a + (b - a) * follow;
    return {
      x: mix(from.x, to.x),
      y: mix(from.y, to.y),
      z: mix(from.z, to.z),
      visibility: to.visibility,
    };
  });
}

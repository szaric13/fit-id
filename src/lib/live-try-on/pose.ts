export type Point = { x: number; y: number };
export type Joint = Point & {
  /** Distance from the camera, smaller is closer. */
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

/** How someone stands towards the camera. */
export type Turn = {
  /**
   * In radians. 0 faces the camera, a quarter turn to the own left is
   * positive, and half a turn shows the back.
   */
  angle: number;
  /** Shoulder joints apart, in pixels, as if seen from the front. */
  width: number;
};
export type Pose = Record<JointName, Joint> & { turn?: Turn };

const jointNames = Object.keys(jointIndexes) as JointName[];

const mapPose = (read: (name: JointName) => Joint, turn?: Turn): Pose => ({
  ...(Object.fromEntries(
    jointNames.map((name) => [name, read(name)]),
  ) as Record<JointName, Joint>),
  turn,
});

/** Joints that keep their distances to each other when someone turns. */
const trunk: JointName[] = [
  "leftEar",
  "rightEar",
  "leftShoulder",
  "rightShoulder",
  "leftHip",
  "rightHip",
];

/**
 * The model also gives the joints in meters, with a depth that can be trusted.
 * The depth in the picture is much too large when someone turns.
 */
function readTurn(
  world: Omit<Joint, "visibility">[],
  pixels: (name: JointName) => Point,
): { turn: Turn; perMeter: number } {
  const meters = (name: JointName) => world[jointIndexes[name]];
  const left = meters("leftShoulder");
  const right = meters("rightShoulder");
  /** How far the joints are spread out, across and upright. */
  const spread = (read: (name: JointName) => Point) => {
    const points = trunk.map(read);
    const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    return Math.hypot(...points.map((point) => distance(point, { x, y })));
  };
  const apart = Math.hypot(
    left.x - right.x,
    left.y - right.y,
    left.z - right.z,
  );
  const perMeter = spread(pixels) / (spread(meters) || 1);
  return {
    turn: {
      angle: Math.atan2(left.z - right.z, left.x - right.x),
      width: apart * perMeter,
    },
    perMeter,
  };
}

/** Turns the model's 0 to 1 coordinates into pixels of the picture. */
export function readPose(
  landmarks: Joint[],
  width: number,
  height: number,
  /** The same joints in meters. */
  world?: Omit<Joint, "visibility">[],
): Pose {
  const read = (name: JointName) => {
    const { x, y, z, visibility } = landmarks[jointIndexes[name]];
    return { x: x * width, y: y * height, z: z * width, visibility };
  };
  if (!world) return mapPose(read);
  const { turn, perMeter } = readTurn(world, read);
  return mapPose(
    (name) => ({ ...read(name), z: world[jointIndexes[name]].z * perMeter }),
    turn,
  );
}

export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Calms the small tremble of the model, but follows real movement at once. */
export function smoothPose(previous: Pose | null, next: Pose): Pose {
  if (!previous) return next;
  const scale = Math.max(distance(next.leftShoulder, next.rightShoulder), 1);
  return mapPose(
    (name) => {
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
    },
    smoothTurn(previous.turn, next.turn),
  );
}

/** Half a turn to the left and to the right are the same place. */
const shortest = (angle: number) =>
  Math.atan2(Math.sin(angle), Math.cos(angle));

function smoothTurn(from: Turn | undefined, to: Turn | undefined) {
  if (!from || !to) return to;
  const change = shortest(to.angle - from.angle);
  const follow = Math.min(0.3 + Math.abs(change) * 1.2, 1);
  return {
    angle: shortest(from.angle + change * follow),
    width: from.width + (to.width - from.width) * 0.3,
  };
}

/**
 * The pose with left and right as the camera sees them, and whether it sees
 * the back. A back then fits a picture of a back like a front fits a front.
 * The angle that remains is about a quarter turn at most.
 */
export function asSeen(
  pose: Pose,
  /** Keeps the side that was seen before, until the other one is clear. */
  wasBehind?: boolean,
): { pose: Pose; fromBehind: boolean } {
  const { turn } = pose;
  const border = wasBehind === undefined ? 0 : wasBehind ? 0.14 : -0.14;
  if (!turn || Math.cos(turn.angle) >= border) {
    return { pose, fromBehind: false };
  }
  const other = (name: JointName) =>
    (name.startsWith("left")
      ? name.replace("left", "right")
      : name.replace("right", "left")) as JointName;
  return {
    pose: mapPose((name) => pose[other(name)], {
      ...turn,
      angle: shortest(turn.angle + Math.PI),
    }),
    fromBehind: true,
  };
}

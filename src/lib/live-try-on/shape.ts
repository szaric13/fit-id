import {
  drawnLength,
  drawnWidth,
  type LiveBody,
  type LiveGarment,
} from "@/lib/live-try-on/fit";
import {
  distance,
  type Joint,
  type Point,
  type Pose,
} from "@/lib/live-try-on/pose";

/** Drawing steps in pixels: move, line, curve and close. */
export type Step =
  | ["M", Point]
  | ["L", Point]
  | ["C", Point, Point, Point]
  | ["Z"];
export type Path = Step[];

export type Part = {
  outline: Path;
  /** The visible edge, when the outline partly lies inside the garment. */
  edge?: Path;
  /** Seams, collars and folds that are drawn as thin lines. */
  lines: Path[];
  /** Smaller surfaces in a darker shade, such as lapels. */
  panels: Path[];
  buttons: Point[];
  /** Where the shading runs from one edge to the other. */
  shade: [Point, Point];
};

export type GarmentShape = {
  parts: Part[];
  /** Forearms and hands in front of the body, which cover the garment. */
  arms: { line: Point[]; radius: number }[];
  /** The size of the drawing, for line widths and buttons. */
  unit: number;
};

export type ShapeResult =
  | { visible: true; shape: GarmentShape }
  | { visible: false; missing: "shoulders" | "legs" | "standing" };

/** 1 is the person's left, which is on the right of the camera picture. */
export type Side = 1 | -1;
const sides: Side[] = [1, -1];

export const isVisible = (...joints: Joint[]) =>
  joints.every(({ visibility }) => visibility >= 0.5);

export const add = (a: Point, b: Point, scale = 1): Point => ({
  x: a.x + b.x * scale,
  y: a.y + b.y * scale,
});
export const between = (a: Point, b: Point, share = 0.5): Point => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
});
export function direction(from: Point, to: Point): Point {
  const length = distance(from, to) || 1;
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

/** Goes from 0 to 1 between two values, slowly at both ends. */
export const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
/** A quarter turn, from the way to the left arm to the way to the feet. */
const turnRight = ({ x, y }: Point): Point => ({ x: -y, y: x });

/** The body as a small map: `across` runs to its left, `down` to the feet. */
export type Frame = {
  top: Point;
  across: Point;
  down: Point;
  /** Shoulder joints apart. */
  width: number;
  /** Shoulders to hips. */
  torso: number;
  /** Hip joints apart. */
  hipWidth: number;
  /** How far the body is turned away from the camera, see Turn. */
  lean: number;
  /** A place on the body, measured from between the shoulders. */
  at: (sideways: number, below: number) => Point;
};

export function readFrame(pose: Pose): Frame {
  const { leftShoulder, rightShoulder, leftHip, rightHip } = pose;
  const top = between(leftShoulder, rightShoulder);
  const line = direction(rightShoulder, leftShoulder);
  const shoulders = distance(leftShoulder, rightShoulder);
  const lean = pose.turn?.angle ?? 0;
  // Seen from the side, the line between the shoulders means nothing.
  const reliable = smooth(0.5, 0.85, Math.cos(lean));
  const hipsVisible = isVisible(leftHip, rightHip);
  const hips = between(leftHip, rightHip);
  // On a laptop the hips are often outside the picture. Then the body is
  // assumed to continue straight down from the shoulders.
  const down = hipsVisible
    ? direction(top, hips)
    : direction(
        { x: 0, y: 0 },
        between({ x: 0, y: 1 }, turnRight(line), reliable),
      );
  const level = { x: down.y, y: -down.x };
  const across = direction({ x: 0, y: 0 }, between(level, line, reliable));
  // Turned sideways the shoulders come together, but the clothes do not.
  const full = pose.turn
    ? pose.turn.width +
      (shoulders - pose.turn.width) * smooth(0.8, 0.95, Math.cos(lean))
    : shoulders;
  const torso = hipsVisible ? distance(top, hips) : full * 1.5;
  const width = Math.max(full, torso * 0.42);
  const hipWidth = hipsVisible
    ? Math.max(distance(leftHip, rightHip), width * 0.5)
    : width * 0.62;
  return {
    top,
    across,
    down,
    width,
    torso,
    hipWidth,
    lean,
    at: (sideways, below) => add(add(top, down, below), across, sideways),
  };
}

/** The knees are then about as high as the hips. */
export function isSeated(pose: Pose, { down, torso }: Frame) {
  const { leftHip, rightHip, leftKnee, rightKnee } = pose;
  if (!isVisible(leftHip, rightHip, leftKnee, rightKnee)) return false;
  const hips = between(leftHip, rightHip);
  const knees = between(leftKnee, rightKnee);
  const drop = (knees.x - hips.x) * down.x + (knees.y - hips.y) * down.y;
  return drop < torso * 0.55;
}

type Edge = { bend: Point; end: Point };
type Limb = {
  outer: Edge;
  inner: Edge;
  /** Directions before the joint, through it and after it. */
  first: Point;
  middle: Point;
  second: Point;
};

/**
 * Both edges of a sleeve or trouser leg around the line of the limb. The outer
 * edge is the one away from the body, also when the limb is raised.
 */
function limbEdges(
  side: Side,
  [start, bend, end]: [Point, Point, Point],
  [bendRadius, endRadius]: [number, number],
): Limb {
  const first = direction(start, bend);
  const second = direction(bend, end);
  const middle = direction({ x: 0, y: 0 }, add(first, second));
  const edge = (sign: number): Edge => {
    const away = ({ x, y }: Point): Point => ({
      x: y * side * sign,
      y: -x * side * sign,
    });
    return {
      bend: add(bend, away(middle), bendRadius),
      end: add(end, away(second), endRadius),
    };
  };
  return { outer: edge(1), inner: edge(-1), first, middle, second };
}

/** A smooth edge from bend to end, or back. */
function along(edge: Edge, { middle, second }: Limb, back = false): Step {
  const reach = distance(edge.bend, edge.end) / 3;
  const nearBend = add(edge.bend, middle, reach);
  const nearEnd = add(edge.end, second, -reach);
  return back
    ? ["C", nearEnd, nearBend, edge.bend]
    : ["C", nearBend, nearEnd, edge.end];
}

export function readArm(
  pose: Pose,
  { across, down, width }: Frame,
  side: Side,
) {
  const [shoulder, elbow, wrist, hand] =
    side === 1
      ? [pose.leftShoulder, pose.leftElbow, pose.leftWrist, pose.leftHand]
      : [pose.rightShoulder, pose.rightElbow, pose.rightWrist, pose.rightHand];
  // An arm outside the picture is assumed to hang down.
  const bend = isVisible(elbow)
    ? elbow
    : add(add(shoulder, down, width * 0.8), across, side * width * 0.12);
  const seen = isVisible(elbow, wrist);
  const end = seen ? wrist : add(bend, down, width * 0.72);
  return { shoulder, bend, end, wrist, hand, seen };
}

/** Height of the neck base above the shoulder joints, in shoulder widths. */
const NECK_TOP = 0.34;

type UpperStyle = {
  sleeves: "short" | "long" | null;
  /** Lowest point of the neck opening below the shoulder joints. */
  neck: number;
  neckWidth: number;
  /** Room at the hem, compared with the body above it. */
  flare: number;
  /** Extra width of a thick fabric. */
  thickness: number;
};

const upperStyles = {
  tshirts: {
    sleeves: "short",
    neck: -0.12,
    neckWidth: 0.26,
    flare: 1,
    thickness: 0,
  },
  shirts: {
    sleeves: "long",
    neck: -0.12,
    neckWidth: 0.23,
    flare: 1.02,
    thickness: 0,
  },
  knitwear: {
    sleeves: "long",
    neck: -0.15,
    neckWidth: 0.26,
    flare: 0.97,
    thickness: 0.04,
  },
  outerwear: {
    sleeves: "long",
    neck: -0.04,
    neckWidth: 0.27,
    flare: 1.12,
    thickness: 0.06,
  },
  dresses: {
    sleeves: null,
    neck: 0.1,
    neckWidth: 0.31,
    flare: 1.45,
    thickness: 0,
  },
} satisfies Record<Exclude<LiveGarment["category"], "trousers">, UpperStyle>;

type UpperCategory = keyof typeof upperStyles;

/** The corners of one half of the garment, from the neck down to the hem. */
type Half = Record<"neck" | "shoulder" | "armpit" | "waist" | "hem", Point>;

/** A sleeve that grows out of the body between shoulder tip and armpit. */
function sleeve(
  pose: Pose,
  frame: Frame,
  side: Side,
  kind: "short" | "long",
  room: number,
  body: Half,
): Part {
  const { shoulder, bend, end } = readArm(pose, frame, side);
  const radius = (share: number) =>
    frame.width * share * (1 + (room - 1) * 0.9);
  const isShort = kind === "short";
  const line: [Point, Point, Point] = isShort
    ? [shoulder, between(shoulder, bend, 0.4), between(shoulder, bend, 0.76)]
    : [shoulder, bend, between(bend, end, 0.98)];
  const limb = limbEdges(
    side,
    line,
    isShort ? [radius(0.215), radius(0.215)] : [radius(0.17), radius(0.125)],
  );
  const { outer, inner, first, middle } = limb;
  const reach = distance(body.shoulder, outer.bend);
  const cuff = isShort ? 0.86 : 0.91;

  return {
    outline: [
      ["M", body.shoulder],
      [
        "C",
        // Rounds the shoulder before the sleeve follows the arm.
        add(
          add(body.shoulder, frame.across, side * reach * 0.2),
          first,
          reach * 0.14,
        ),
        add(outer.bend, middle, -reach * 0.35),
        outer.bend,
      ],
      along(outer, limb),
      ["L", inner.end],
      along(inner, limb, true),
      ["L", body.armpit],
      ["Z"],
    ],
    lines: [
      [
        ["M", between(outer.bend, outer.end, cuff)],
        ["L", between(inner.bend, inner.end, cuff)],
      ],
    ],
    panels: [],
    buttons: [],
    shade: [outer.bend, inner.bend],
  };
}

/** The lower half of a long sleeve once more, for an arm held in front. */
function forearm(pose: Pose, frame: Frame, side: Side, room: number): Part {
  const { shoulder, bend, end } = readArm(pose, frame, side);
  const radius = (share: number) =>
    frame.width * share * (1 + (room - 1) * 0.9);
  const limb = limbEdges(
    side,
    [shoulder, bend, between(bend, end, 0.98)],
    [radius(0.17), radius(0.125)],
  );
  const { outer, inner, first } = limb;
  const round = radius(0.2);
  const edge: Path = [
    ["M", outer.bend],
    along(outer, limb),
    ["L", inner.end],
    along(inner, limb, true),
  ];
  return {
    edge,
    outline: [
      ...edge,
      // Rounds the elbow, so that no edge shows inside the sleeve.
      [
        "C",
        add(inner.bend, first, -round),
        add(outer.bend, first, -round),
        outer.bend,
      ],
      ["Z"],
    ],
    lines: [
      [
        ["M", between(outer.bend, outer.end, 0.91)],
        ["L", between(inner.bend, inner.end, 0.91)],
      ],
    ],
    panels: [],
    buttons: [],
    shade: [outer.bend, inner.bend],
  };
}

/** An arm behind the back stays behind the garment. */
export function isInFront(
  pose: Pose,
  { wrist, seen }: ReturnType<typeof readArm>,
) {
  const depth = (pose.leftShoulder.z + pose.rightShoulder.z) / 2;
  return seen && wrist.z <= depth;
}

/** Whether the arm lies across the body instead of hanging next to it. */
function isAcross(pose: Pose, frame: Frame, side: Side) {
  const arm = readArm(pose, frame, side);
  const { x, y } = frame.across;
  const sideways =
    (arm.wrist.x - frame.top.x) * x + (arm.wrist.y - frame.top.y) * y;
  return isInFront(pose, arm) && sideways * side < frame.width * 0.45;
}

function upperGarment(
  pose: Pose,
  frame: Frame,
  category: UpperCategory,
  garment: LiveGarment,
  body: LiveBody,
): Part[] {
  const style: UpperStyle = upperStyles[category];
  const { across, down, width, torso, hipWidth, at } = frame;
  const room = drawnWidth(garment, body) + style.thickness;
  // Sitting down, a long garment would hang in the air below the seat.
  const longest = isSeated(pose, frame) ? 1.12 : Infinity;
  const length =
    torso * Math.min(drawnLength(garment, body, width / torso), longest);

  const chestHalf = width * 0.58 * room;
  const waistHalf = width * 0.51 * room * (category === "dresses" ? 0.86 : 1);
  const hipHalf = Math.max(hipWidth * 0.84 * Math.max(room, 1), waistHalf);
  const coversHips = length > torso * 0.95;
  const hemHalf =
    (coversHips ? Math.max(hipHalf, chestHalf * 0.96) : waistHalf) *
    style.flare;
  const waistAt = torso * 0.62;
  const below = length - waistAt;

  const half = (side: Side): Half => {
    const joint = side === 1 ? pose.leftShoulder : pose.rightShoulder;
    return {
      neck: at(side * width * style.neckWidth, -width * NECK_TOP),
      shoulder: style.sleeves
        ? add(
            add(joint, down, -width * 0.16),
            across,
            side * width * (0.05 + (room - 1) * 0.3),
          )
        : at(side * width * (style.neckWidth + 0.12), -width * 0.27),
      armpit: at(side * chestHalf, width * 0.36),
      waist: at(side * waistHalf, waistAt),
      hem: at(side * hemHalf, length),
    };
  };
  const left = half(1);
  const right = half(-1);

  /** The front of the neck opening, from the person's right to the left. */
  const neckDepth = width * (style.neck + NECK_TOP);
  const neckCurve = (gap: number): Step => {
    // A curve reaches three quarters of the way to its guide points.
    const guide = (neckDepth + gap) / 0.75;
    return [
      "C",
      add(add(right.neck, across, -gap), down, guide),
      add(add(left.neck, across, gap), down, guide),
      add(left.neck, across, gap),
    ];
  };

  const front: Part = {
    outline: [
      ["M", left.neck],
      ["L", left.shoulder],
      [
        "C",
        between(left.shoulder, left.armpit, 0.4),
        add(left.armpit, down, -width * 0.14),
        left.armpit,
      ],
      [
        "C",
        add(left.armpit, down, torso * 0.12),
        add(left.waist, down, -torso * 0.12),
        left.waist,
      ],
      [
        "C",
        add(left.waist, down, below * 0.35),
        add(left.hem, down, -below * 0.35),
        left.hem,
      ],
      // The hem hangs a little lower in the middle.
      [
        "C",
        at(hemHalf * 0.5, length + width * 0.03),
        at(-hemHalf * 0.5, length + width * 0.03),
        right.hem,
      ],
      [
        "C",
        add(right.hem, down, -below * 0.35),
        add(right.waist, down, below * 0.35),
        right.waist,
      ],
      [
        "C",
        add(right.waist, down, -torso * 0.12),
        add(right.armpit, down, torso * 0.12),
        right.armpit,
      ],
      [
        "C",
        add(right.armpit, down, -width * 0.14),
        between(right.shoulder, right.armpit, 0.4),
        right.shoulder,
      ],
      ["L", right.neck],
      neckCurve(0),
      ["Z"],
    ],
    shade: [at(-chestHalf, torso * 0.5), at(chestHalf, torso * 0.5)],
    ...upperDetails(category),
  };

  function upperDetails(kind: UpperCategory) {
    const lines: Path[] = [];
    const panels: Path[] = [];
    const buttons: Point[] = [];
    const throat = width * style.neck;
    const collar = (gap: number): Path => [
      ["M", add(right.neck, across, -gap)],
      neckCurve(gap),
    ];
    const hemLine = (above: number): Path => [
      ["M", at(-hemHalf, length - above)],
      [
        "C",
        at(-hemHalf * 0.5, length - above + width * 0.03),
        at(hemHalf * 0.5, length - above + width * 0.03),
        at(hemHalf, length - above),
      ],
    ];

    if (kind === "tshirts") {
      lines.push(collar(width * 0.045), hemLine(width * 0.06));
    }
    if (kind === "knitwear") {
      lines.push(collar(width * 0.08), hemLine(width * 0.16));
    }
    if (kind === "shirts") {
      for (const side of sides) {
        const { neck } = side === 1 ? left : right;
        panels.push([
          ["M", neck],
          ["L", at(0, throat + width * 0.02)],
          ["L", at(side * width * 0.17, throat + width * 0.19)],
          [
            "L",
            add(add(neck, across, side * width * 0.08), down, width * 0.13),
          ],
          ["Z"],
        ]);
      }
      lines.push([
        ["M", at(width * 0.035, throat + width * 0.05)],
        ["L", at(width * 0.035, length)],
      ]);
      for (
        let y = throat + width * 0.18;
        y < length * 0.94;
        y += width * 0.27
      ) {
        buttons.push(at(0, y));
      }
    }
    if (kind === "outerwear") {
      const closes = torso * 0.68;
      for (const side of sides) {
        const { neck } = side === 1 ? left : right;
        const lapel = (sideways: number, deeper: number): Step => [
          "L",
          add(add(neck, across, side * width * sideways), down, width * deeper),
        ];
        panels.push([
          ["M", neck],
          lapel(0.13, 0.42),
          lapel(0.04, 0.47),
          lapel(0.11, 0.57),
          ["L", at(0, closes)],
          ["Z"],
        ]);
        lines.push([
          ["M", at(side * waistHalf * 0.38, torso * 1.03)],
          ["L", at(side * waistHalf * 0.85, torso * 0.99)],
        ]);
      }
      lines.push([
        ["M", at(0, closes)],
        ["L", at(0, length)],
      ]);
      for (const step of [0.08, 0.36, 0.64]) {
        buttons.push(at(width * 0.07, closes + width * step));
      }
    }
    if (kind === "dresses") {
      lines.push([
        ["M", at(-waistHalf, waistAt)],
        [
          "C",
          at(-waistHalf * 0.4, waistAt + width * 0.05),
          at(waistHalf * 0.4, waistAt + width * 0.05),
          at(waistHalf, waistAt),
        ],
      ]);
      for (const share of [-0.6, -0.2, 0.25, 0.65]) {
        lines.push([
          ["M", at(waistHalf * share, waistAt + width * 0.14)],
          ["L", at(hemHalf * share, length * 0.98)],
        ]);
      }
    }
    return { lines, panels, buttons };
  }

  const { sleeves } = style;
  if (!sleeves) return [front];
  return [
    ...sides.map((side) =>
      sleeve(pose, frame, side, sleeves, room, side === 1 ? left : right),
    ),
    front,
    ...sides
      .filter((side) => sleeves === "long" && isAcross(pose, frame, side))
      .map((side) => forearm(pose, frame, side, room)),
  ];
}

/** Half the hem width of each cut, in hip joint distances. */
const hemWidths = { slim: 0.33, regular: 0.42, relaxed: 0.56, oversized: 0.64 };

/** One outline for both legs, so that no seam shows where they meet. */
function trousers(
  pose: Pose,
  frame: Frame,
  garment: LiveGarment,
  body: LiveBody,
): Part[] {
  const { across, down, torso, hipWidth, at } = frame;
  const room = drawnWidth(garment, body);
  const hipHalf = hipWidth * 0.95 * room;
  const waistHalf = hipHalf * 0.86;
  const waistAt = torso * 0.74;
  const crotch = at(0, torso + hipWidth * (0.42 + (room - 1) * 0.5));
  const hem = hipWidth * hemWidths[garment.cut ?? "regular"];
  const kneeRadius = (hipWidth * 0.46 * room + hem) / 2;

  const leg = (side: Side) => {
    const [hip, knee, ankle] =
      side === 1
        ? [pose.leftHip, pose.leftKnee, pose.leftAnkle]
        : [pose.rightHip, pose.rightKnee, pose.rightAnkle];
    const end = isVisible(ankle)
      ? between(knee, ankle, 1.02)
      : add(knee, direction(hip, knee), distance(hip, knee) * 0.92);
    const edges = limbEdges(side, [hip, knee, end], [kneeRadius, hem]);
    const outerHip = add(hip, across, side * (hipHalf - hipWidth * 0.5));
    const reach = distance(outerHip, edges.outer.bend) * 0.35;
    const crease: Path = [
      ["M", add(between(hip, knee, 0.25), across, side * hipWidth * 0.06)],
      ["L", knee],
      ["L", end],
    ];
    return { ...edges, outerHip, reach, crease };
  };
  const left = leg(1);
  const right = leg(-1);
  const band = torso * 0.075;
  const sag = torso * 0.02;

  return [
    {
      outline: [
        ["M", at(-waistHalf, waistAt)],
        [
          "C",
          at(-waistHalf * 0.4, waistAt + sag),
          at(waistHalf * 0.4, waistAt + sag),
          at(waistHalf, waistAt),
        ],
        [
          "C",
          at(hipHalf * 0.94, waistAt + torso * 0.1),
          add(left.outerHip, down, -torso * 0.1),
          left.outerHip,
        ],
        [
          "C",
          add(left.outerHip, left.first, left.reach),
          add(left.outer.bend, left.middle, -left.reach),
          left.outer.bend,
        ],
        along(left.outer, left),
        ["L", left.inner.end],
        along(left.inner, left, true),
        ["L", crotch],
        ["L", right.inner.bend],
        along(right.inner, right),
        ["L", right.outer.end],
        along(right.outer, right, true),
        [
          "C",
          add(right.outer.bend, right.middle, -right.reach),
          add(right.outerHip, right.first, right.reach),
          right.outerHip,
        ],
        [
          "C",
          add(right.outerHip, down, -torso * 0.1),
          at(-hipHalf * 0.94, waistAt + torso * 0.1),
          at(-waistHalf, waistAt),
        ],
        ["Z"],
      ],
      lines: [
        [
          ["M", at(-hipHalf, waistAt + band)],
          [
            "C",
            at(-waistHalf * 0.4, waistAt + band + sag),
            at(waistHalf * 0.4, waistAt + band + sag),
            at(hipHalf, waistAt + band),
          ],
        ],
        [
          ["M", at(0, waistAt + band + sag)],
          ["L", crotch],
        ],
        ...[left, right].map(({ crease }) => crease),
      ],
      panels: [],
      buttons: [at(0, waistAt + band * 0.6 + sag)],
      shade: [at(-hipHalf, torso), at(hipHalf, torso)],
    },
  ];
}

/** Where to draw the garment on this body, or what the camera has to see. */
export function garmentShape(
  pose: Pose,
  garment: LiveGarment,
  body: LiveBody,
  fromBehind = false,
): ShapeResult {
  if (!isVisible(pose.leftShoulder, pose.rightShoulder)) {
    return { visible: false, missing: "shoulders" };
  }
  const { category } = garment;
  const { leftHip, rightHip, leftKnee, rightKnee } = pose;
  if (
    category === "trousers" &&
    !isVisible(leftHip, rightHip, leftKnee, rightKnee)
  ) {
    return { visible: false, missing: "legs" };
  }

  const frame = readFrame(pose);
  // Sitting, the thighs point at the camera, which no picture can follow.
  if (category === "trousers" && isSeated(pose, frame)) {
    return { visible: false, missing: "standing" };
  }
  const parts =
    category === "trousers"
      ? trousers(pose, frame, garment, body)
      : upperGarment(pose, frame, category, garment, body);

  // Buttons, lapels and pockets are on the front.
  if (fromBehind) {
    for (const part of parts) {
      part.panels = [];
      part.buttons = [];
      if (!["tshirts", "knitwear"].includes(category)) part.lines = [];
    }
  }

  const longSleeves =
    category !== "trousers" && upperStyles[category].sleeves === "long";
  const arms = sides.flatMap((side) => {
    const arm = readArm(pose, frame, side);
    if (!isInFront(pose, arm)) return [];
    const { shoulder, bend, end, wrist, hand } = arm;
    const tip = add(hand, direction(wrist, hand), frame.width * 0.12);
    const line = longSleeves
      ? [wrist, tip]
      : [between(shoulder, bend, 0.85), bend, end, tip];
    return [{ line, radius: frame.width * 0.1 }];
  });
  return { visible: true, shape: { parts, arms, unit: frame.width } };
}

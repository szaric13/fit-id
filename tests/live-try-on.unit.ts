import { expect, test } from "@playwright/test";
import { colorFor } from "../src/lib/live-try-on/colors";
import { drawnLength, drawnWidth } from "../src/lib/live-try-on/fit";
import {
  readPose,
  smoothPose,
  type Joint,
  type Pose,
} from "../src/lib/live-try-on/pose";
import {
  garmentShape,
  type GarmentShape,
  type Path,
} from "../src/lib/live-try-on/shape";

/** A person of 1000 pixels facing the camera, with hanging arms. */
function standing(changes: Partial<Record<keyof Pose, Partial<Joint>>> = {}) {
  const joints: Record<keyof Pose, [number, number]> = {
    leftShoulder: [600, 250],
    rightShoulder: [400, 250],
    leftElbow: [630, 410],
    rightElbow: [370, 410],
    leftWrist: [640, 550],
    rightWrist: [360, 550],
    leftHand: [640, 590],
    rightHand: [360, 590],
    leftHip: [565, 550],
    rightHip: [435, 550],
    leftKnee: [570, 750],
    rightKnee: [430, 750],
    leftAnkle: [570, 940],
    rightAnkle: [430, 940],
  };
  return Object.fromEntries(
    Object.entries(joints).map(([name, [x, y]]) => [
      name,
      { x, y, z: 0, visibility: 1, ...changes[name as keyof Pose] },
    ]),
  ) as Pose;
}

const hidden = { visibility: 0.1 };
const pointsOf = (path: Path) =>
  path.flatMap((step) => step.slice(1) as { x: number; y: number }[]);
const partsOf = (result: ReturnType<typeof garmentShape>) => {
  if (!result.visible) throw new Error(result.missing);
  return result.shape;
};
function box({ parts }: GarmentShape) {
  const points = parts.flatMap(({ outline }) => pointsOf(outline));
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}
const tee = { category: "tshirts", cut: "regular" } as const;

test("a T-shirt covers shoulders and hips and is symmetric", () => {
  const { left, right, top, bottom } = box(
    partsOf(garmentShape(standing(), tee, {})),
  );
  expect(left).toBeLessThan(400);
  expect(right).toBeGreaterThan(600);
  expect(left + right).toBeCloseTo(1000, 0);
  // From just above the shoulders to between hips and knees.
  expect(top).toBeGreaterThan(150);
  expect(top).toBeLessThan(250);
  expect(bottom).toBeGreaterThan(550);
  expect(bottom).toBeLessThan(750);
});

test("each category ends where it should", () => {
  const bottom = (category: Parameters<typeof garmentShape>[1]["category"]) =>
    box(partsOf(garmentShape(standing(), { category, cut: "regular" }, {})))
      .bottom;
  expect(bottom("tshirts")).toBeLessThan(bottom("outerwear"));
  expect(bottom("outerwear")).toBeLessThan(bottom("dresses"));
  expect(bottom("trousers")).toBeGreaterThan(900);
});

test("a larger size is drawn wider and longer", () => {
  const body = { chest: 94, shoulder_width: 44 };
  const draw = (chest: number, length: number) =>
    box(partsOf(garmentShape(standing(), { ...tee, chest, length }, body)));
  const small = draw(98, 66);
  const large = draw(118, 74);
  expect(large.right - large.left).toBeGreaterThan(small.right - small.left);
  expect(large.bottom).toBeGreaterThan(small.bottom);
});

test("unknown measurements use the cut, and extreme ones are limited", () => {
  expect(drawnWidth({ category: "shirts", cut: "slim" }, {})).toBeLessThan(
    drawnWidth({ category: "shirts", cut: "oversized" }, {}),
  );
  expect(drawnWidth({ ...tee, chest: 300 }, { chest: 60 })).toBe(1.5);
  expect(drawnLength(tee, {}, 0.67)).toBe(1.24);
  expect(
    drawnLength({ ...tee, length: 300 }, { shoulder_width: 30 }, 0.67),
  ).toBeCloseTo(1.24 * 1.25);
});

test("asks for the parts of the body it needs", () => {
  const noLegs = standing({ leftKnee: hidden, rightKnee: hidden });
  expect(garmentShape(noLegs, tee, {}).visible).toBe(true);
  expect(garmentShape(noLegs, { category: "trousers", cut: null }, {})).toEqual(
    { visible: false, missing: "legs" },
  );
  expect(garmentShape(standing({ leftShoulder: hidden }), tee, {})).toEqual({
    visible: false,
    missing: "shoulders",
  });
});

test("works for a laptop picture that ends at the chest", () => {
  const upperBody = standing({
    leftHip: hidden,
    rightHip: hidden,
    leftKnee: hidden,
    rightKnee: hidden,
    leftElbow: hidden,
    rightElbow: hidden,
  });
  const { bottom, left, right } = box(
    partsOf(garmentShape(upperBody, tee, {})),
  );
  expect(bottom).toBeGreaterThan(500);
  expect(left + right).toBeCloseTo(1000, 0);
});

test("a hand in front of the body covers the garment, one behind does not", () => {
  const front = standing({ leftWrist: { x: 500, y: 420, z: -80 } });
  const back = standing({
    leftWrist: { x: 500, y: 420, z: 80 },
    rightWrist: { z: 80 },
  });
  expect(partsOf(garmentShape(front, tee, {})).arms).toHaveLength(2);
  expect(partsOf(garmentShape(back, tee, {})).arms).toHaveLength(0);
  // A long sleeve has to follow that arm in front of the body.
  const shirt = { category: "shirts", cut: null } as const;
  const parts = (pose: Pose) => partsOf(garmentShape(pose, shirt, {})).parts;
  expect(parts(front)).toHaveLength(parts(standing()).length + 1);
});

test("a long garment does not hang below a seated person", () => {
  const seated = standing({
    leftKnee: { x: 600, y: 600 },
    rightKnee: { x: 400, y: 600 },
  });
  const coat = { category: "outerwear", cut: null } as const;
  const bottom = (pose: Pose) =>
    box(partsOf(garmentShape(pose, coat, {}))).bottom;
  expect(bottom(seated)).toBeLessThan(bottom(standing()) - 100);
});

test("raised arms, a turned body and odd input never break the drawing", () => {
  const poses = [
    standing({
      leftElbow: { x: 640, y: 120 },
      leftWrist: { x: 600, y: 10 },
      rightElbow: { x: 230, y: 250 },
      rightWrist: { x: 80, y: 250 },
    }),
    standing({ leftShoulder: { x: 505 }, rightShoulder: { x: 495 } }),
    standing({ leftShoulder: { x: 400 }, rightShoulder: { x: 600 } }),
    standing({ leftShoulder: { x: 500 }, rightShoulder: { x: 500 } }),
  ];
  for (const pose of poses) {
    for (const category of [
      "tshirts",
      "shirts",
      "knitwear",
      "outerwear",
      "dresses",
      "trousers",
    ] as const) {
      const { parts, arms } = partsOf(
        garmentShape(pose, { category, cut: null }, {}),
      );
      const numbers = [
        ...parts.flatMap(({ outline, lines, panels, buttons, shade }) => [
          ...[outline, ...lines, ...panels].flatMap(pointsOf),
          ...buttons,
          ...shade,
        ]),
        ...arms.flatMap(({ line }) => line),
      ].flatMap(({ x, y }) => [x, y]);
      expect(numbers.every(Number.isFinite)).toBe(true);
    }
  }
});

test("small trembling is calmed, real movement is followed", () => {
  const start = standing();
  const moved = (by: number) =>
    smoothPose(start, standing({ leftWrist: { x: 640 + by } })).leftWrist.x -
    640;
  expect(moved(2)).toBeLessThan(1);
  expect(moved(100)).toBeCloseTo(100);
  expect(smoothPose(null, start)).toBe(start);
});

test("model coordinates become pixels", () => {
  const landmarks = Array.from({ length: 33 }, (_, i) => ({
    x: i / 100,
    y: 0.5,
    z: 0,
    visibility: 1,
  }));
  expect(readPose(landmarks, 1000, 600).leftShoulder).toMatchObject({
    x: 110,
    y: 300,
  });
});

test("color words of a source become screen colors", () => {
  expect(colorFor("Dark red")).toBe(colorFor("red"));
  expect(colorFor("BLACK")).toBe(colorFor("black"));
  expect(colorFor("Aubergine")).toBe(colorFor(null));
});

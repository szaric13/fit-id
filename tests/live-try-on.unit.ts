import { expect, test } from "@playwright/test";
import { colorFor } from "../src/lib/live-try-on/colors";
import { drawnLength, drawnWidth } from "../src/lib/live-try-on/fit";
import { lightFrom } from "../src/lib/live-try-on/light";
import {
  COLOR_SIZE,
  cropAround,
  followBody,
  LIGHT_SIZE,
  lightOnClothes,
  MASK_SIZE,
  steadyCrop,
  type PersonMask,
} from "../src/lib/live-try-on/person-mask";
import {
  armSkin,
  moveMask,
  readArmShifts,
  shiftArms,
} from "../src/lib/live-try-on/arms";
import { createFollower } from "../src/lib/live-try-on/follower";
import { createPace, levels } from "../src/lib/live-try-on/pace";
import {
  garmentBacks,
  garmentPhotos,
  type GarmentPhoto,
} from "../src/lib/live-try-on/garments";
import {
  armParts,
  bodyNet,
  careAround,
  fitPhoto,
  photoFor,
  upperLegs,
  type PhotoFit,
} from "../src/lib/live-try-on/photo-fit";
import {
  readSilhouette,
  smoothSilhouette,
} from "../src/lib/live-try-on/silhouette";
import {
  asSeen,
  distance,
  readPose,
  smoothPose,
  type Joint,
  type JointName,
  type Pose,
} from "../src/lib/live-try-on/pose";
import {
  garmentShape,
  readFrame,
  type GarmentShape,
  type Path,
} from "../src/lib/live-try-on/shape";

/** A person of 1000 pixels facing the camera, with hanging arms. */
function standing(changes: Partial<Record<JointName, Partial<Joint>>> = {}) {
  const joints: Record<JointName, [number, number]> = {
    leftEar: [530, 150],
    rightEar: [470, 150],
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
      { x, y, z: 0, visibility: 1, ...changes[name as JointName] },
    ]),
  ) as Record<JointName, Joint>;
}

/** The same person after a turn, in degrees. 90 looks to the own left. */
function turned(degrees: number) {
  const angle = (degrees / 180) * Math.PI;
  const joints = Object.fromEntries(
    Object.entries(standing()).map(([name, joint]) => {
      if (!joint) return [name, joint];
      const sideways = (joint as Joint).x - 500;
      return [
        name,
        {
          ...(joint as Joint),
          x: 500 + sideways * Math.cos(angle),
          z: sideways * Math.sin(angle),
        },
      ];
    }),
  ) as Record<JointName, Joint>;
  // As the model gives them: shares of the picture, and meters.
  const order: Partial<Record<JointName, number>> = {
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
  const landmarks: Joint[] = [];
  const world: Joint[] = [];
  for (const [name, index] of Object.entries(order)) {
    const { x, y, z, visibility } = joints[name as JointName];
    landmarks[index] = { x: x / 1000, y: y / 1000, z: z / 1000, visibility };
    world[index] = {
      x: (x - 500) / 500,
      y: (y - 550) / 500,
      z: z / 500,
      visibility,
    };
  }
  return readPose(landmarks, 1000, 1000, world);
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
  expect(garmentShape(seated, { category: "trousers", cut: null }, {})).toEqual(
    { visible: false, missing: "standing" },
  );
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

const { tee: teePhoto, hoodie: hoodiePhoto } = garmentPhotos;
const hoodie = { category: "knitwear", cut: "relaxed" } as const;

test("every kind of garment has a picture", () => {
  expect(photoFor("tshirts", "Heavyweight T-Shirt")).toBe("tee");
  expect(photoFor("knitwear", "Heavyweight Hoodie")).toBe("hoodie");
  expect(photoFor("knitwear", "Chunky Roll-Neck Jumper")).toBe("sweater");
  expect(photoFor("outerwear", "Hooded Parka")).toBe("coat");
  expect(photoFor("shirts", "Oxford Shirt")).toBe("shirt");
  expect(photoFor("dresses", "Midi Dress")).toBe("dress");
  expect(photoFor("trousers", "Chinos")).toBe("trousers");
  expect(photoFor("trousers", "Pleated Wide-Leg Trousers")).toBe(
    "wideTrousers",
  );
});

test("the fabric moves from joint to joint and grows with the size", () => {
  const body = { chest: 94, shoulder_width: 44 };
  const { shoulders, hemY } = teePhoto;
  const center = (shoulders.left.x + shoulders.right.x) / 2;
  const pose = standing();
  const fit = fitPhoto(teePhoto, pose, tee, {});
  expect(distance(fit.body(shoulders.left), pose.leftShoulder)).toBeLessThan(8);
  expect(distance(fit.body(shoulders.right), pose.rightShoulder)).toBeLessThan(
    8,
  );

  const hem = (chest: number, length: number) => {
    const sized = fitPhoto(teePhoto, pose, { ...tee, chest, length }, body);
    return [-0.2, 0.2].map((x) => sized.body({ x: center + x, y: hemY }));
  };
  const [left, right] = hem(98, 66);
  const [largeLeft, largeRight] = hem(118, 74);
  expect(left.y).toBeGreaterThan(530);
  expect(largeRight.x - largeLeft.x).toBeGreaterThan(right.x - left.x);
  expect(largeLeft.y).toBeGreaterThan(left.y);
});

test("sleeves follow the arms and stay attached to the shoulders", () => {
  const [rightShoulder, , rightWrist] = hoodiePhoto.limbs.right;
  const leftWrist = hoodiePhoto.limbs.left[2];
  const poses = [
    standing(),
    standing({
      rightElbow: { x: 230, y: 250 },
      rightWrist: { x: 80, y: 250 },
    }),
    standing({ rightWrist: { x: 480, y: 400, z: -80 } }),
  ];
  for (const pose of poses) {
    const fit = fitPhoto(hoodiePhoto, pose, hoodie, {});
    expect(distance(fit.sleeve(rightWrist, -1), pose.rightWrist)).toBeLessThan(
      20,
    );
    const seam = { x: rightShoulder.x + 0.02, y: rightShoulder.y - 0.06 };
    expect(distance(fit.sleeve(seam, -1), fit.body(seam))).toBeLessThan(12);
  }
  const pose = standing();
  const fit = fitPhoto(hoodiePhoto, pose, hoodie, {});
  expect(distance(fit.sleeve(leftWrist, 1), pose.leftWrist)).toBeLessThan(20);
});

/** A mask with a person in a T-shirt: neck, body of a given width, arms. */
function maskOf(
  pose: Pose,
  half: number,
  { sleeveEnd = 0.6, hem = 580 } = {},
): PersonMask {
  const crop = cropAround(pose, { width: 1000, height: 1000 });
  const pixels = new Uint8Array(MASK_SIZE * MASK_SIZE * 4);
  for (let row = 0; row < MASK_SIZE; row += 1) {
    for (let column = 0; column < MASK_SIZE; column += 1) {
      const x = crop.x + ((column + 0.5) / MASK_SIZE) * crop.side;
      const y = crop.y + ((row + 0.5) / MASK_SIZE) * crop.side;
      const arm = Math.min(Math.abs(x - 615), Math.abs(x - 385)) < 22;
      const channel =
        y > 230 && y < 700 && Math.abs(x - 500) < half
          ? 2
          : arm && y > 250 && y < 560
            ? y < 250 + 160 * sleeveEnd
              ? 2
              : 1
            : y > 80 && y <= 230 && Math.abs(x - 500) < 35
              ? 1
              : null;
      if (channel === null) continue;
      const index = (row * MASK_SIZE + column) * 4;
      pixels[index + channel] = 255;
      pixels[index + 3] = 255;
    }
  }
  const colors = new Uint8ClampedArray(COLOR_SIZE * COLOR_SIZE * 4);
  for (let i = 0; i < COLOR_SIZE * COLOR_SIZE; i += 1) {
    const y =
      crop.y + ((Math.floor(i / COLOR_SIZE) + 0.5) / COLOR_SIZE) * crop.side;
    // A light top over dark trousers.
    colors.fill(y < hem ? 200 : 40, i * 4, i * 4 + 3);
  }
  return {
    crop,
    pixels,
    colors,
    light: new Uint8Array(LIGHT_SIZE * LIGHT_SIZE),
  };
}

test("the mask gives the outline, the collar and the old sleeves", () => {
  const pose = standing();
  const { halves, shoulders, collar, neck, sleeves } = readSilhouette(
    maskOf(pose, 88),
    pose,
  );
  expect(halves.left[1]).toBeCloseTo(0.44, 1);
  expect(halves.right[1]).toBeCloseTo(0.44, 1);
  expect(collar).toBeCloseTo(-0.1, 1);
  expect(neck[0]).toBeCloseTo(0.17, 1);
  expect(shoulders[0]).toBeCloseTo(0.1, 1);
  expect(sleeves[0]).toBeCloseTo(0.6, 1);

  // The hem of the old top, and stripes that are not one.
  const hemOf = (hem: number) =>
    readSilhouette(maskOf(pose, 88, { hem }), pose).hem;
  expect(hemOf(580)).toBeCloseTo(1.1, 1);
  expect(hemOf(490)).toBeCloseTo(0.8, 1);
  expect(hemOf(1000)).toBeNull();

  // The garment rests on the shoulders, also when they are higher.
  const seen = readSilhouette(maskOf(pose, 88), pose);
  const onShoulder = (height: number) =>
    fitPhoto(
      teePhoto,
      pose,
      tee,
      {},
      { ...seen, shoulders: [height, height] },
    ).body({ x: 0.71, y: 0.06 }).y;
  expect(onShoulder(0.26)).toBeLessThan(onShoulder(0.18) - 10);

  // A sleeve is never narrower than the arm inside it.
  const sleeveEdge = (arm: number) =>
    fitPhoto(teePhoto, pose, tee, {}, { ...seen, arms: [arm, arm] }).sleeve(
      { x: 0.9, y: 0.4 },
      1,
    ).x;
  expect(seen.arms[0]).toBeCloseTo(0.1, 1);
  expect(sleeveEdge(0.24)).toBeGreaterThan(sleeveEdge(0.1) + 5);

  // A wider body gets a wider garment, on both sides.
  const side = { x: 0.75, y: 0.6 };
  const across = (half: number) =>
    fitPhoto(
      teePhoto,
      pose,
      tee,
      {},
      readSilhouette(maskOf(pose, half), pose),
    ).body(side).x;
  expect(across(110)).toBeGreaterThan(across(88));
});

test("an outline changes slowly and survives missing parts", () => {
  const seen = {
    lean: 0,
    halves: { left: [0.4, 0.4, null], right: [0.4, null, 0.5] },
    shoulders: [0.18, null] as [number | null, number | null],
    collar: null,
    hem: null,
    neck: [0.2, null] as [number | null, number | null],
    arms: [0.1, null] as [number | null, number | null],
    sleeves: [null, 0.6] as [number | null, number | null],
  };
  expect(smoothSilhouette(null, seen)).toBe(seen);
  const next = smoothSilhouette(seen, {
    lean: 0,
    halves: { left: [0.8, null, 0.5], right: [null, 0.4, 0.5] },
    shoulders: [null, 0.2],
    collar: -0.1,
    hem: 1.1,
    neck: [null, 0.2],
    arms: [null, 0.1],
    sleeves: [0.5, null],
  });
  expect(next.halves.left[0]).toBeGreaterThan(0.4);
  expect(next.halves.left[0]).toBeLessThan(0.6);
  expect(next.halves.left.slice(1)).toEqual([0.4, 0.5]);
  expect(next.halves.right[0]).toBe(0.4);
  expect(next.collar).toBe(-0.1);

  // After a turn the body looks different, so the new outline counts at once.
  const after = { ...seen, lean: 0.8, collar: 0.1 };
  const followed = smoothSilhouette({ ...seen, collar: -0.1 }, after);
  expect(followed.collar).toBeCloseTo(0.1);
  expect(followed.lean).toBeCloseTo(0.8);
  const { pose } = asSeen(turned(70));
  const wide = readSilhouette(maskOf(standing(), 110), standing());
  const edge = (outline: typeof wide | null) =>
    fitPhoto(teePhoto, pose, tee, {}, outline).body({ x: 0.75, y: 0.6 }).x;
  expect(edge(wide)).toBeCloseTo(edge(null), 0);
  expect(edge({ ...wide, lean: pose.turn!.angle })).toBeGreaterThan(
    edge(null) + 2,
  );
});

test("the part with the person stays still until it no longer fits", () => {
  const size = { width: 1000, height: 1000 };
  const first = steadyCrop(null, cropAround(standing(), size));
  const wanted = cropAround(standing(), size);
  expect(steadyCrop(first, { ...wanted, x: wanted.x + 5 })).toBe(first);
  const moved = steadyCrop(first, { ...wanted, x: wanted.x + 300 });
  expect(moved).not.toBe(first);
  expect(moved.side).toBeGreaterThan(wanted.side);
});

test("an older mask moves and grows with the body", () => {
  const crop = { x: 100, y: 200, side: 400 };
  const from = { top: { x: 300, y: 300 }, width: 100 };
  expect(followBody(crop, from, from)).toEqual(crop);
  expect(
    followBody(crop, from, { top: { x: 340, y: 300 }, width: 200 }),
  ).toEqual({ x: -60, y: 100, side: 800 });
});

test("light on old clothes is kept, but not beyond its limits", () => {
  const colors = new Uint8ClampedArray(COLOR_SIZE * COLOR_SIZE * 4);
  for (let i = 0; i < COLOR_SIZE * COLOR_SIZE; i += 1) {
    colors.fill(i % COLOR_SIZE < COLOR_SIZE / 2 ? 230 : 40, i * 4, i * 4 + 3);
  }
  const row = (LIGHT_SIZE * LIGHT_SIZE) / 2;
  const clothes = new Uint8Array(MASK_SIZE * MASK_SIZE * 4).fill(255);
  const light = lightOnClothes(colors, clothes);
  expect(light[row + 2]).toBeGreaterThan(140);
  expect(light[row + LIGHT_SIZE - 3]).toBeLessThan(110);
  expect(light[row + LIGHT_SIZE - 3]).toBeGreaterThanOrEqual(89);
  const nobody = new Uint8Array(clothes.length);
  expect([...new Set(lightOnClothes(colors, nobody))]).toEqual([128]);
});

test("the mirror gets lighter on a device that cannot follow", () => {
  const run = (milliseconds: number, pictures: number) => {
    const pace = createPace();
    for (let i = 0; i < pictures; i += 1) pace.note(milliseconds);
    return pace;
  };
  expect(run(35, 500).now).toBe(levels[0]);
  expect(run(45, 21).now).toBe(levels[1]);
  // An older outline is the last thing to accept.
  expect(levels.slice(0, -1).every((level) => level.maskEvery === 1)).toBe(
    true,
  );
  expect(run(80, 500).now).toBe(levels[levels.length - 1]);
  expect(run(80, 500).average).toBeCloseTo(80);

  // Single hiccups do not count.
  const pace = createPace();
  for (let i = 0; i < 300; i += 1) pace.note(i % 6 ? 18 : 90);
  expect(pace.now).toBe(levels[0]);
});

test("trousers and long sleeves underneath are left alone", () => {
  const [shoulder, elbow, wrist] = teePhoto.limbs.left;
  expect(careAround(teePhoto, { x: 0.5, y: 0.5 })).toBe(1);
  expect(careAround(teePhoto, { x: 0.5, y: teePhoto.hemY })).toBe(0);
  expect(careAround(teePhoto, shoulder, 1)).toBe(1);
  expect(careAround(teePhoto, elbow, 1)).toBe(0);
  expect(careAround(teePhoto, wrist, 1)).toBe(0);

  const pose = standing();
  expect(upperLegs(teePhoto, pose)).toHaveLength(2);
  expect(upperLegs(teePhoto, standing({ leftHip: hidden }))).toHaveLength(0);
  // A coat covers trousers, but not on the lap of someone who sits.
  const lap = standing({
    leftKnee: { x: 600, y: 600 },
    rightKnee: { x: 400, y: 600 },
  });
  expect(upperLegs(garmentPhotos.coat, pose)).toHaveLength(0);
  expect(upperLegs(garmentPhotos.coat, lap)).toHaveLength(2);

  const short = readSilhouette(maskOf(pose, 88), pose);
  const long = { ...short, sleeves: [null, null] as [null, null] };
  const sleeves = (photo: GarmentPhoto, seen: typeof short) =>
    armParts(photo, pose, seen).filter(({ sleeve }) => sleeve > 0);
  expect(sleeves(teePhoto, short)).toHaveLength(0);
  // Both parts of both arms, but not the hands.
  expect(sleeves(teePhoto, long)).toHaveLength(4);
  expect(sleeves(hoodiePhoto, long)).toHaveLength(0);
  // A dress without sleeves shows those of the top under it.
  expect(sleeves(garmentPhotos.dress, short)).toHaveLength(2);
});

test("trousers follow the legs and begin under the old top", () => {
  for (const name of ["trousers", "wideTrousers"] as const) {
    const trousers = garmentPhotos[name];
    const garment = { category: "trousers", cut: "regular" } as const;
    const pose = standing({
      leftKnee: { x: 640, y: 740 },
      leftAnkle: { x: 700, y: 920 },
    });
    const [, knee, ankle] = trousers.limbs.left;
    const fit = fitPhoto(trousers, pose, garment, {});
    expect(distance(fit.sleeve(knee, 1), pose.leftKnee)).toBeLessThan(20);
    expect(distance(fit.sleeve(ankle, 1), pose.leftAnkle)).toBeLessThan(20);
    expect(fit.topEnds).toBeNull();

    const waist = (hem: number) => {
      const seen = readSilhouette(maskOf(pose, 88, { hem }), pose);
      const { body, topEnds } = fitPhoto(trousers, pose, garment, {}, seen);
      return { y: body({ x: 0.5, y: trousers.topY }).y, topEnds: topEnds! };
    };
    expect(waist(480).y).toBeLessThan(480);
    expect(waist(580).y).toBeLessThan(580);
    expect(waist(580).topEnds).toBeGreaterThan(waist(480).topEnds);
  }
});

test("a top covers one that is a little longer", () => {
  const pose = standing();
  const seen = readSilhouette(maskOf(pose, 88), pose);
  const hem = (oldHem: number | null) =>
    fitPhoto(teePhoto, pose, tee, {}, { ...seen, hem: oldHem }).body({
      x: 0.5,
      y: teePhoto.hemY,
    }).y;
  expect(hem(1.2)).toBeGreaterThan(hem(null) + 20);
  expect(hem(0.8)).toBe(hem(null));
});

test("the mirror knows how far someone has turned", () => {
  for (const degrees of [0, 40, 80, 100, 150, 180, -60, -120]) {
    const pose = turned(degrees);
    expect((pose.turn!.angle / Math.PI) * 180).toBeCloseTo(degrees, 0);

    const { pose: seen, fromBehind } = asSeen(pose);
    expect(fromBehind).toBe(Math.abs(degrees) > 90);
    // What the camera sees on the right is always called left.
    expect(seen.leftShoulder.x).toBeGreaterThan(seen.rightShoulder.x);
    expect(Math.abs(seen.turn!.angle)).toBeLessThanOrEqual(Math.PI / 2);
    // The body keeps its width, also when the shoulders hide each other.
    const { width, down, across } = readFrame(seen);
    expect(width).toBeGreaterThan(150);
    expect(width).toBeLessThan(215);
    expect(down.y).toBeGreaterThan(0.99);
    expect(across.x).toBeGreaterThan(0.99);
  }
  expect(asSeen(standing()).fromBehind).toBe(false);
});

test("a turn is followed the short way around", () => {
  const calm = smoothPose(turned(175), turned(-175));
  expect(Math.abs(calm.turn!.angle)).toBeGreaterThan(3);
  const slow = smoothPose(turned(0), turned(4)).turn!.angle;
  expect(slow).toBeGreaterThan(0);
  expect(slow).toBeLessThan(turned(4).turn!.angle);
});

test("clothes go around a turned body", () => {
  const middleOf = (photo: GarmentPhoto) => ({
    x: (photo.shoulders.left.x + photo.shoulders.right.x) / 2,
    y: (photo.shoulders.left.y + photo.hips.left.y) / 2,
  });
  const look = (degrees: number, garmentName: "tee" | "coat") => {
    const { pose, fromBehind } = asSeen(turned(degrees));
    const [photo, other]: GarmentPhoto[] = fromBehind
      ? [garmentBacks[garmentName], garmentPhotos[garmentName]]
      : [garmentPhotos[garmentName], garmentBacks[garmentName]];
    const fit = fitPhoto(photo, pose, tee, {});
    const otherFit = fitPhoto(other, pose, tee, {}, null, fit);
    return { photo, other, fit, otherFit };
  };

  // Seen straight, everything shows the front as it was photographed.
  const { fit: straight } = look(0, "tee");
  const middle = middleOf(garmentPhotos.tee);
  const spot = straight.spot(middle);
  expect(straight.round).toBe(0);
  expect(spot.fabric).toBeCloseTo(middle.x, 5);
  expect(spot.facing).toBeGreaterThan(0.99);

  for (const name of ["tee", "coat"] as const) {
    for (const degrees of [35, 80, 100, 145, -35, -80, -100, -145]) {
      const { photo, other, fit, otherFit } = look(degrees, name);
      expect(fit.round).toBeGreaterThan(0.99);
      // The surface moves, so the middle of the body shows another place.
      const seen = fit.spot(middleOf(photo));
      expect(Math.abs(seen.fabric - middleOf(photo).x)).toBeGreaterThan(0.05);

      // Every place of the body shows the one side or the other, never both.
      const row = (which: GarmentPhoto, y: number) =>
        bodyNet(which, 18, 26)[Math.round(y * 26)];
      const front = row(photo, 0.5).map((point) => fit.spot(point).facing);
      const back = row(other, 0.5).map((p) => otherFit.spot(p, true).facing);
      expect(Math.max(...front)).toBeGreaterThan(0);
      expect(Math.max(...back)).toBeGreaterThan(0);

      // Where the one side ends, the other one begins.
      const edgeOf = (which: GarmentPhoto, side: PhotoFit) => {
        const places = row(which, 0.5).map((point) => side.body(point).x);
        return [places[1], places[places.length - 2]];
      };
      edgeOf(photo, fit).forEach((x, i) =>
        expect(Math.abs(x - edgeOf(other, otherFit)[i])).toBeLessThan(6),
      );

      // Both sides end at the same height, and beside the body is nothing.
      expect(otherFit.hem).toBeCloseTo(fit.hem, 5);
      const [outside] = row(photo, 0.5);
      expect(fit.spot(outside).side).toBeLessThan(0.05);
    }
  }

  // The arm on the far side is behind the body, the near one in front.
  expect(look(80, "tee").fit).toMatchObject({ far: 1 });
  expect(look(-80, "tee").fit).toMatchObject({ far: -1 });
  expect(look(80, "tee").fit.hides(1)).toBeGreaterThan(0.9);
  expect(look(80, "tee").fit.hides(-1)).toBe(0);
  expect(look(10, "tee").fit.hides(1)).toBe(0);
  // From the side, a body is narrower than from the front.
  const widthOf = (degrees: number) => {
    const { photo, fit } = look(degrees, "tee");
    const row = bodyNet(photo, 18, 26)[14];
    return fit.body(row[row.length - 2]).x - fit.body(row[1]).x;
  };
  expect(widthOf(85)).toBeLessThan(widthOf(0) * 0.85);
  expect(widthOf(85)).toBeGreaterThan(widthOf(0) * 0.5);
  expect(widthOf(180)).toBeGreaterThan(widthOf(0) * 0.85);
});

test("a drawing from behind has no buttons", () => {
  const shirt = { category: "shirts", cut: "regular" } as const;
  const buttons = (fromBehind: boolean) =>
    partsOf(garmentShape(standing(), shirt, {}, fromBehind)).parts.flatMap(
      (part) => part.buttons,
    ).length;
  expect(buttons(false)).toBeGreaterThan(3);
  expect(buttons(true)).toBe(0);
});

/** A mask with a body and with arms along the lines of this pose. */
function armsMask(pose: Pose, beside = 0): PersonMask {
  const mask = maskOf(pose, 88);
  mask.pixels.fill(0);
  const { crop, pixels } = mask;
  const near = (x: number, y: number, a: Joint, b: Joint) => {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const share = Math.min(
      Math.max(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0),
      1,
    );
    return Math.hypot(x - a.x - dx * share, y - a.y - dy * share) < 20;
  };
  for (let row = 0; row < MASK_SIZE; row += 1) {
    for (let column = 0; column < MASK_SIZE; column += 1) {
      const x = crop.x + ((column + 0.5) / MASK_SIZE) * crop.side;
      const y = crop.y + ((row + 0.5) / MASK_SIZE) * crop.side;
      const arm = (["left", "right"] as const).some(
        (side) =>
          near(x - beside, y, pose[`${side}Shoulder`], pose[`${side}Elbow`]) ||
          near(x - beside, y, pose[`${side}Elbow`], pose[`${side}Wrist`]),
      );
      const body = Math.abs(x - 500) < 88 && y > 250 && y < 600;
      if (!arm && !body) continue;
      const index = (row * MASK_SIZE + column) * 4;
      pixels[index + (arm ? 1 : 2)] = 255;
      pixels[index + 3] = 255;
    }
  }
  return mask;
}
const skinAt = ({ crop, pixels }: PersonMask, x: number, y: number) =>
  pixels[
    (Math.floor(((y - crop.y) / crop.side) * MASK_SIZE) * MASK_SIZE +
      Math.floor(((x - crop.x) / crop.side) * MASK_SIZE)) *
      4 +
      1
  ];
/** Arms held away from the body, where their outline is free. */
const apart = (changes: Parameters<typeof standing>[0] = {}) =>
  standing({
    leftElbow: { x: 720, y: 380 },
    leftWrist: { x: 800, y: 520 },
    leftHand: { x: 820, y: 555 },
    rightElbow: { x: 280, y: 380 },
    rightWrist: { x: 200, y: 520 },
    rightHand: { x: 180, y: 555 },
    ...changes,
  });

test("arms are brought in line with the outline", () => {
  const pose = apart();
  const exact = readArmShifts(armsMask(pose), pose);
  expect(Math.hypot(exact.left.elbow.x, exact.left.elbow.y)).toBeLessThan(6);
  expect(Math.hypot(exact.left.wrist.x, exact.left.wrist.y)).toBeLessThan(6);

  // The arm is really 25 pixels further to the right than the model says.
  const shifts = readArmShifts(armsMask(pose, 25), pose);
  const better = shiftArms(pose, shifts);
  for (const name of ["leftElbow", "leftWrist", "rightWrist"] as const) {
    expect(better[name].x).toBeGreaterThan(pose[name].x + 8);
  }
  expect(better.leftShoulder).toEqual(pose.leftShoulder);

  // In front of the body there is no outline to follow.
  const covered = standing({
    leftElbow: { x: 560, y: 380 },
    leftWrist: { x: 470, y: 400 },
  });
  const none = readArmShifts(armsMask(covered, 10), covered);
  expect(none.left.wrist).toEqual({ x: 0, y: 0 });
});

test("skin of an arm is found where the model is wrong about it", () => {
  // The forearm lies across the chest, higher than the model says.
  const real = standing({
    leftElbow: { x: 610, y: 400 },
    leftWrist: { x: 450, y: 330 },
  });
  const guess = standing({
    leftElbow: { x: 610, y: 400 },
    leftWrist: { x: 450, y: 390 },
    leftHand: { x: 420, y: 390 },
  });
  const mask = armsMask(real);
  const marks = armSkin(mask, armParts(teePhoto, guess));
  const marked = (x: number, y: number) => {
    const at = (value: number, from: number) =>
      Math.floor(((value - from) / mask.crop.side) * MASK_SIZE);
    return marks[at(y, mask.crop.y) * MASK_SIZE + at(x, mask.crop.x)];
  };
  expect(marked(530, 365)).toBe(255);
  expect(marked(455, 332)).toBe(255);
  // Not the clothes, nor the shoulder that the sleeve covers.
  expect(marked(500, 480)).toBe(0);
  expect(marked(602, 270)).toBe(0);
});

test("an older outline moves along with the arms", () => {
  const before = apart();
  const after = apart({
    leftElbow: { x: 720, y: 240 },
    leftWrist: { x: 860, y: 160 },
    leftHand: { x: 890, y: 140 },
  });
  const mask = armsMask(before);
  expect(skinAt(mask, 780, 485)).toBe(255);
  expect(moveMask(mask, before, before).pixels).toBe(mask.pixels);

  const moved = moveMask(mask, before, after);
  // The arm is gone from its old place and is visible in the new one.
  expect(skinAt(moved, 780, 485)).toBe(0);
  expect(skinAt(moved, 800, 194)).toBe(255);
  // The other arm did not move, and the original is not changed.
  expect(skinAt(moved, 220, 485)).toBe(255);
  expect(skinAt(mask, 780, 485)).toBe(255);
});

test("the follower asks for a new outline only when it has to", () => {
  const size = { width: 1000, height: 1000 };
  let reads = 0;
  const look = (follower: ReturnType<typeof createFollower>, now = 0) =>
    follower.look(
      () => {
        reads += 1;
        return { mask: maskOf(standing(), 88), took: now ? 200 : 10 };
      },
      { now, every: 2, withLegs: false, size },
    );
  const follower = createFollower();
  expect(follower.see(null)).toBeNull();
  expect(look(follower)).toBeNull();
  for (let i = 0; i < 6; i += 1) {
    follower.see(standing());
    expect(look(follower)?.fromBehind).toBe(false);
  }
  expect(reads).toBe(3);

  // A fast turn does not wait, but a slow device gets its breaks.
  reads = 0;
  const turning = createFollower();
  for (const degrees of [0, 40, 80, 120, 160]) {
    turning.see(turned(degrees));
    look(turning);
  }
  expect(reads).toBe(5);
  expect(look(turning)?.fromBehind).toBe(true);
  reads = 0;
  const slow = createFollower();
  for (let i = 0; i < 6; i += 1) {
    slow.see(turned(i * 40));
    look(slow, 1000 + i * 50);
  }
  expect(reads).toBe(1);
});

test("front and back do not flicker when someone stands sideways", () => {
  expect(asSeen(turned(94), false).fromBehind).toBe(false);
  expect(asSeen(turned(86), true).fromBehind).toBe(true);
  expect(asSeen(turned(100), false).fromBehind).toBe(true);
  expect(asSeen(turned(80), true).fromBehind).toBe(false);
});

test("an arm in front of the body does not change its width", () => {
  const free = readSilhouette(maskOf(standing(), 88), standing());
  expect(free.halves.left[0]).not.toBeNull();
  const covered = standing({
    leftElbow: { x: 620, y: 380 },
    leftWrist: { x: 470, y: 370 },
    leftHand: { x: 440, y: 370 },
  });
  const { halves } = readSilhouette(maskOf(standing(), 88), covered);
  expect(halves.left[0]).toBeNull();
  expect(halves.right[0]).toBeNull();
  expect(smoothSilhouette(free, { ...free, halves }).halves).toEqual(
    free.halves,
  );
});

test("the body hides an arm behind it", () => {
  const hidden = (z: number) =>
    fitPhoto(
      hoodiePhoto,
      standing({ leftWrist: { x: 520, y: 480, z } }),
      hoodie,
      {},
    ).hides(1);
  expect(hidden(-60)).toBe(0);
  expect(hidden(140)).toBeGreaterThan(0.9);
});

test("a small turn keeps both sides of the garment", () => {
  // Otherwise old clothes would show on one side of the body.
  const fit = fitPhoto(teePhoto, asSeen(turned(2)).pose, tee, {});
  expect(fit.round).toBe(0);
  for (const row of bodyNet(teePhoto, 18, 26)) {
    for (const point of row) expect(fit.spot(point).facing).toBe(1);
  }
});

test("odd poses never break the fabric", () => {
  for (const pose of [
    standing({ leftShoulder: { x: 500 }, rightShoulder: { x: 500 } }),
    standing({ leftElbow: { x: 600, y: 250 }, leftWrist: { x: 600, y: 250 } }),
    standing({ leftHip: hidden, rightHip: hidden, leftElbow: hidden }),
    asSeen(turned(90)).pose,
    asSeen(turned(-91)).pose,
    asSeen({ ...turned(90), leftHip: standing({ leftHip: hidden }).leftHip })
      .pose,
  ]) {
    const seen = readSilhouette(maskOf(standing(), 88), pose);
    for (const photo of [
      ...Object.values(garmentPhotos),
      ...Object.values(garmentBacks),
    ] as GarmentPhoto[]) {
      const fit = fitPhoto(photo, pose, tee, {}, seen);
      for (const point of bodyNet(photo, 6, 6).flat()) {
        for (const isOther of [false, true]) {
          const values = Object.values(fit.spot(point, isOther));
          expect(values.every(Number.isFinite)).toBe(true);
        }
      }
      const places = [0, 0.25, 0.5, 0.75, 1].flatMap((x) =>
        [0, 0.3, 0.6, 1].flatMap((y) => [
          fit.body({ x, y }),
          fit.sleeve({ x, y }, 1),
          fit.sleeve({ x, y }, -1),
        ]),
      );
      const arms = armParts(photo, pose, seen).flatMap(({ from, to }) => [
        from,
        to,
      ]);
      for (const { x, y } of [...places, ...arms]) {
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      }
      for (const point of [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ]) {
        for (const side of [undefined, 1, -1] as const) {
          expect(Number.isFinite(careAround(photo, point, side))).toBe(true);
        }
      }
    }
  }
});

test("clothes get the light of the room", () => {
  const room = (r: number, g: number, b: number) =>
    lightFrom(new Uint8ClampedArray([r, g, b, 255, r, g, b, 255]));
  const dark = room(20, 20, 20);
  const bright = room(200, 200, 200);
  expect(dark[0]).toBeLessThan(bright[0]);
  expect(dark[0]).toBeGreaterThan(0.6);
  const lamp = room(180, 130, 80);
  expect(lamp[0]).toBeGreaterThan(lamp[2]);
  expect(room(0, 0, 0).every(Number.isFinite)).toBe(true);
});

import { expect, test } from "@playwright/test";
import { noSizeText, reasonText } from "../src/components/sizing/reason-text";
import { measurements } from "../src/lib/fit-profile/definitions";
import {
  recommendSize,
  type BodyMeasurement,
  type SizeOption,
  type SizingInput,
} from "../src/lib/sizing/recommend";
import { sizingRules, type ComparedType } from "../src/lib/sizing/rules";
import { toSizeOptions } from "../src/lib/sizing/size-options";

const body = (
  values: Record<string, number>,
  confidence: BodyMeasurement["confidence"] = "high",
) =>
  Object.fromEntries(
    Object.entries(values).map(([type, value]) => [
      type,
      { value, confidence, source: "manual" as const },
    ]),
  );

/** Sizes S to XL with a chest of 98, 102, 106 and 110 cm. */
const shirtSizes: SizeOption[] = ["S", "M", "L", "XL"].map((label, i) => ({
  label,
  measurements: { chest: 98 + 4 * i, shoulder_width: 43 + 1.2 * i },
}));

const shirt: SizingInput = {
  category: "shirts",
  cut: "regular",
  stretch: "none",
  sizes: shirtSizes,
  body: body({ chest: 94, shoulder_width: 44 }),
  preferredFit: null,
  preferredComfort: null,
  feedback: {},
};

function recommended(changes: Partial<SizingInput> = {}) {
  const result = recommendSize({ ...shirt, ...changes });
  if (result.status !== "recommended") throw new Error(result.status);
  return result;
}
const codes = (changes: Partial<SizingInput>) =>
  recommended(changes).reasons.map(({ code }) => code);

// The first four examples are worked out by hand in docs/SMART_SIZE.md.
test("example 1: a regular shirt with complete measurements", () => {
  expect(recommended()).toEqual({
    status: "recommended",
    size: "L",
    alternative: { size: "XL", direction: "looser" },
    confidence: "high",
    reasons: [],
    comparisons: [
      { type: "chest", body: 94, garment: 106, ease: 12, verdict: "intended" },
      {
        type: "shoulder_width",
        body: 44,
        garment: 45.4,
        ease: 1.4,
        verdict: "intended",
      },
    ],
    lengthNotes: [],
  });
});

test("example 2: a slim shirt for someone who likes a regular fit", () => {
  const result = recommended({
    cut: "slim",
    preferredFit: "regular",
    body: body({ chest: 97.5, shoulder_width: 44 }),
  });
  expect(result).toMatchObject({
    size: "L",
    alternative: { size: "XL", direction: "looser" },
    confidence: "medium",
    reasons: [{ code: "close_call", sizes: ["L", "XL"] }],
  });
});

test("example 3: trousers where the hips rule out the smaller size", () => {
  const sizes = [46, 48, 50].map((label, i) => ({
    label: String(label),
    measurements: { waist: 80 + 4 * i, hips: 98 + 4 * i, thigh: 60 + 2 * i },
  }));
  const result = recommended({
    category: "trousers",
    stretch: "low",
    sizes,
    body: body({ waist: 79, hips: 100, thigh: 56 }),
  });
  expect(result).toMatchObject({
    size: "48",
    // Size 50 would be 9 cm wider at the waist, so it is not offered.
    alternative: null,
    confidence: "medium",
    reasons: [{ code: "waist_height_unknown" }],
  });
  expect(result.comparisons).toMatchObject([
    { type: "waist", ease: 5, verdict: "looser" },
    { type: "hips", ease: 2, verdict: "intended" },
    { type: "thigh", ease: 6, verdict: "intended" },
  ]);
});

test("example 4: a waist that would slide down outweighs roomier hips", () => {
  const sizes = [34, 36, 38, 40].map((label, i) => ({
    label: String(label),
    measurements: { waist: 66 + 4 * i, hips: 94 + 4 * i, thigh: 62 + 2 * i },
  }));
  const result = recommended({
    category: "trousers",
    cut: "relaxed",
    stretch: "low",
    sizes,
    body: body({ waist: 70, hips: 96, thigh: 57 }),
  });
  expect(result).toMatchObject({
    size: "38",
    alternative: { size: "40", direction: "looser" },
  });
});

test("preferences move the suggestion in the direction they name", () => {
  const chest = (changes: Partial<SizingInput>) =>
    recommended(changes).comparisons[0].garment;
  const plain = chest({});
  expect(chest({ preferredFit: "slim" })).toBeLessThanOrEqual(plain);
  expect(
    chest({ preferredFit: "slim", preferredComfort: "closer" }),
  ).toBeLessThan(plain);
  expect(chest({ preferredFit: "relaxed" })).toBeGreaterThan(plain);
  expect(chest({ preferredComfort: "closer" })).toBeLessThanOrEqual(plain);
  expect(chest({ preferredComfort: "looser" })).toBeGreaterThanOrEqual(plain);
});

test("a larger body never gets a smaller size", () => {
  const order = shirtSizes.map(({ label }) => label);
  for (const cut of ["slim", "regular", "relaxed", "oversized"] as const) {
    for (const stretch of ["none", "low", "medium", "high"] as const) {
      let previous = 0;
      for (let chest = 60; chest <= 130; chest += 0.5) {
        const result = recommendSize({
          ...shirt,
          cut,
          stretch,
          body: body({ chest }),
        });
        if (result.status !== "recommended") continue;
        const index = order.indexOf(result.size);
        expect(index).toBeGreaterThanOrEqual(previous);
        previous = index;
      }
    }
  }
});

test("the order of sizes in the catalog does not matter", () => {
  for (let chest = 80; chest <= 110; chest += 0.5) {
    const input = { ...shirt, body: body({ chest, shoulder_width: 44 }) };
    const reversed = { ...input, sizes: shirtSizes.toReversed() };
    expect(recommendSize(reversed)).toEqual(recommendSize(input));
  }
});

test("stretch allows a closer size that a stiff fabric rules out", () => {
  const input = {
    category: "tshirts",
    cut: "slim",
    sizes: shirtSizes.slice(0, 1),
    body: body({ chest: 101, shoulder_width: 43 }),
  } as const;
  expect(recommendSize({ ...shirt, ...input, stretch: "none" })).toEqual({
    status: "no_size",
    reason: "too_small",
    unmeasured: [],
  });
  expect(recommended({ ...input, stretch: "medium" }).size).toBe("S");
});

test("says so when no size fits", () => {
  expect(recommendSize({ ...shirt, body: body({ chest: 120 }) })).toEqual({
    status: "no_size",
    reason: "too_small",
    unmeasured: [],
  });
  expect(recommendSize({ ...shirt, body: body({ chest: 70 }) })).toEqual({
    status: "no_size",
    reason: "too_large",
    unmeasured: [],
  });
});

test("never suggests a size without the measurements it needs", () => {
  expect(recommendSize({ ...shirt, body: {} })).toEqual({
    status: "needs_measurements",
    missing: ["chest", "shoulder_width"],
  });
  expect(
    recommendSize({ ...shirt, body: body({ shoulder_width: 44 }) }),
  ).toEqual({ status: "needs_measurements", missing: ["chest"] });
  const empty = shirtSizes.map(({ label }) => ({ label, measurements: {} }));
  expect(recommendSize({ ...shirt, sizes: empty })).toEqual({
    status: "no_garment_data",
  });
  expect(recommendSize({ ...shirt, category: "shoes" })).toEqual({
    status: "unsupported",
  });
});

test("missing data lowers confidence and is named", () => {
  expect(recommended({ body: body({ chest: 94 }) })).toMatchObject({
    confidence: "medium",
    reasons: [{ code: "missing_yours", types: ["shoulder_width"] }],
  });

  const [first, ...rest] = shirtSizes;
  const partial = [
    { label: first.label, measurements: { chest: first.measurements.chest } },
    ...rest,
  ];
  const result = recommended({ sizes: partial });
  expect(result.confidence).toBe("medium");
  expect(result.reasons).toContainEqual({
    code: "missing_store",
    types: ["shoulder_width"],
  });
  expect(result.comparisons.map(({ type }) => type)).toEqual(["chest"]);

  expect(
    codes({ sizes: [...shirtSizes, { label: "XXL", measurements: {} }] }),
  ).toContain("sizes_without_data");
  expect(codes({ stretch: null })).toContain("stretch_unknown");
});

test("rough body measurements limit confidence", () => {
  const values = { chest: 94, shoulder_width: 44 };
  const rated = (level: BodyMeasurement["confidence"]) =>
    recommended({ body: body(values, level) }).confidence;
  expect(rated("high")).toBe("high");
  expect(rated("medium")).toBe("medium");
  expect(rated("low")).toBe("low");

  const estimated = body(values);
  estimated.chest = { ...estimated.chest, source: "estimated" as never };
  expect(recommended({ body: estimated }).confidence).toBe("medium");
});

test("a dress judged by the chest alone has low confidence", () => {
  const sizes = shirtSizes.map(({ label, measurements }) => ({
    label,
    measurements: { ...measurements, waist: 80, hips: 110 },
  }));
  const result = recommended({
    category: "dresses",
    sizes,
    body: body({ chest: 94 }),
  });
  expect(result.confidence).toBe("low");
});

test("experience with the same product outranks the rules", () => {
  expect(recommended().size).toBe("L");
  expect(recommended({ feedback: { L: "too_small" } }).size).toBe("XL");
  expect(recommended({ feedback: { L: "too_large" } }).size).toBe("M");
  expect(recommended({ feedback: { M: "as_expected" } })).toMatchObject({
    size: "M",
    confidence: "high",
    reasons: [{ code: "you_said_it_fits", size: "M" }],
  });
  expect(codes({ feedback: { L: "different" } })).toEqual([
    "you_said_different",
  ]);
  expect(
    recommendSize({ ...shirt, feedback: { M: "too_small", L: "too_large" } }),
  ).toEqual({ status: "no_size", reason: "feedback", unmeasured: [] });
});

test("lengths are pointed out but never change the width", () => {
  const sizes = shirtSizes.map(({ label, measurements }) => ({
    label,
    measurements: { ...measurements, sleeve_length: 60 },
  }));
  const person = { chest: 94, shoulder_width: 44 };
  const result = recommended({
    sizes,
    body: body({ ...person, arm_length: 66 }),
  });
  expect(result.size).toBe(recommended().size);
  expect(result.confidence).toBe("high");
  // 60 cm of sleeve and 0.7 cm of dropped shoulder, for a 66 cm arm.
  expect(result.lengthNotes).toEqual([
    { type: "sleeve_length", difference: -5.3 },
  ]);
  const usual = recommended({
    sizes,
    body: body({ ...person, arm_length: 61 }),
  });
  expect(usual.lengthNotes).toEqual([]);
});

test("colors that disagree on a measurement leave it unknown", () => {
  const variant = (size: string, chest: number) => ({
    size_label: size,
    product_measurements: [
      { measurement_type: "chest", value: chest },
      { measurement_type: "length", value: 70 },
    ],
  });
  expect(
    toSizeOptions([variant("S", 98), variant("M", 102), variant("S", 100)]),
  ).toEqual([
    { label: "S", measurements: { length: 70 } },
    { label: "M", measurements: { chest: 102, length: 70 } },
  ]);
});

/** Trousers in three sizes with a waist of 70, 74 and 78 cm. */
const trouserSizes: SizeOption[] = ["S", "M", "L"].map((label, i) => ({
  label,
  measurements: { waist: 70 + 4 * i, hips: 98 + 4 * i, thigh: 60 + 2 * i },
}));

test("a loose size is explained by what is true of the smaller one", () => {
  const uneven = (person: Record<string, number>, stretch: "none" | "high") => {
    const { reasons } = recommended({
      category: "trousers",
      stretch,
      sizes: trouserSizes,
      body: body({ thigh: 52, ...person }),
    });
    const reason = reasons.find(({ code }) => code === "uneven");
    return reason && reasonText(reason);
  };
  expect(uneven({ waist: 73, hips: 80 }, "none")).toBe(
    "This size is clearly loose at the hips, but a smaller one would be too tight elsewhere.",
  );
  // The smaller size can be worn, but the waist would have to stretch a lot.
  expect(uneven({ waist: 76, hips: 84 }, "high")).toBe(
    "This size is clearly loose at the hips, but a smaller one suits you less overall.",
  );
  expect(uneven({ waist: 69, hips: 75 }, "none")).toBe(
    "This size is clearly loose at the hips, and we know of no smaller one to compare.",
  );
});

test("sizes without measurements are not called too small or too large", () => {
  const sizes = [...shirtSizes, { label: "XXL", measurements: {} }];
  const text = (values: Record<string, number>, from = sizes) => {
    const result = recommendSize({ ...shirt, sizes: from, body: body(values) });
    if (result.status !== "no_size") throw new Error(result.status);
    return noSizeText(result);
  };
  expect(text({ chest: 120 })).toBe(
    "Every size that we could compare is likely to be too tight for you. There are no usable measurements for XXL.",
  );
  expect(text({ chest: 120 }, shirtSizes)).toBe(
    "Even the largest size is likely to be too tight for you.",
  );
});

test("never asks for a measurement that the store cannot match", () => {
  const sizes = shirtSizes.map(({ label, measurements: { chest } }) => ({
    label,
    measurements: { chest },
  }));
  expect(recommended({ sizes, body: body({ chest: 94 }) })).toMatchObject({
    confidence: "medium",
    reasons: [{ code: "missing_store", types: ["shoulder_width"] }],
  });
  expect(recommendSize({ ...shirt, sizes, body: {} })).toEqual({
    status: "needs_measurements",
    missing: ["chest"],
  });
});

test("bodies at the ends of the allowed ranges get a sound answer", () => {
  const categories = ["shirts", "dresses", "trousers", "outerwear"] as const;
  // Enough sizes for every body, so that there is always one to suggest.
  const sizes = Array.from({ length: 40 }, (_, i) => ({
    label: String(i),
    measurements: {
      chest: 60 + 4 * i,
      waist: 45 + 4 * i,
      hips: 60 + 4 * i,
      thigh: 30 + 2 * i,
      neck: 25 + i,
      shoulder_width: 28 + 1.2 * i,
    },
  }));
  for (const category of categories) {
    const types = Object.keys(sizingRules[category]!.compare) as ComparedType[];
    // Every combination of the smallest and the largest allowed values.
    for (let mix = 0; mix < 2 ** types.length; mix++) {
      const person = Object.fromEntries(
        types.map((type, i) => [
          type,
          measurements[type][mix & (2 ** i) ? "max" : "min"],
        ]),
      );
      const result = recommended({ category, sizes, body: body(person) });
      for (const { type, ease } of result.comparisons) {
        const { minimum } = sizingRules[category]!.compare[type]!;
        expect(ease).toBeGreaterThanOrEqual(minimum);
      }
      for (const reason of result.reasons) {
        expect(reasonText(reason)).not.toMatch(/undefined|NaN/);
      }
    }
  }
});

test("an answer counts for a size that cannot be compared", () => {
  const sizes = [...shirtSizes, { label: "XXL", measurements: {} }];
  const own = {
    status: "recommended",
    size: "XXL",
    alternative: null,
    confidence: "high",
    reasons: [{ code: "you_said_it_fits", size: "XXL" }],
    comparisons: [],
    lengthNotes: [],
  };
  const feedback = { XXL: "as_expected" } as const;
  expect(recommendSize({ ...shirt, sizes, feedback })).toEqual(own);
  // The same without any body measurements, and without any garment data.
  expect(recommendSize({ ...shirt, sizes, feedback, body: {} })).toEqual(own);
  expect(
    recommendSize({ ...shirt, sizes: sizes.slice(-1), feedback }),
  ).toEqual(own);
  // A size that can be compared as well still shows its comparison.
  expect(
    recommended({ sizes, feedback: { ...feedback, M: "as_expected" } }),
  ).toMatchObject({ size: "M", comparisons: [{ type: "chest" }, {}] });
});

test("length decides between sizes of the same width", () => {
  const sizes = [
    { label: "32/30", measurements: { waist: 82, inseam: 76 } },
    { label: "32/32", measurements: { waist: 82, inseam: 81 } },
    { label: "32/34", measurements: { waist: 82, inseam: 86 } },
    { label: "34/34", measurements: { waist: 87, inseam: 86 } },
  ];
  const trousers = (person: Record<string, number>, from: SizeOption[]) =>
    recommended({ category: "trousers", sizes: from, body: body(person) });

  for (const from of [sizes, sizes.toReversed()]) {
    for (const [inseam, size] of [
      [75, "32/30"],
      [82, "32/32"],
      [88, "32/34"],
    ] as const) {
      expect(trousers({ waist: 81, inseam }, from).size).toBe(size);
    }
    // The waist still matters most, also when a wider size is long enough.
    expect(trousers({ waist: 81, inseam: 90 }, from).size).toBe("32/34");

    const unknown = trousers({ waist: 81 }, from);
    expect(unknown.size).toBe("32/30");
    const reason = unknown.reasons.find(
      ({ code }) => code === "length_unknown",
    );
    expect(reason && reasonText(reason)).toBe(
      "32/30, 32/32 and 32/34 differ only in length. Add your inseam to choose between them.",
    );
  }
});

test("asks for a length only when it would decide", () => {
  const asks = (sizes: SizeOption[]) =>
    codes({ category: "trousers", sizes, body: body({ waist: 81 }) }).includes(
      "length_unknown",
    );
  const size = (label: string, inseam?: number, hips = 104): SizeOption => ({
    label,
    measurements: { waist: 82, hips, ...(inseam ? { inseam } : {}) },
  });
  expect(asks([size("A", 76), size("B", 86)])).toBe(true);
  expect(asks([size("A", 76), size("B")])).toBe(false);
  expect(asks([size("A", 76), size("B", 76)])).toBe(false);
  // Another cut at the hips, which this visitor has not measured.
  expect(asks([size("A", 76), size("B", 86, 110)])).toBe(false);
});

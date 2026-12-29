import { expect, test } from "@playwright/test";
import {
  heightRange,
  measurements,
  measurementTypes,
  weightRange,
} from "../src/lib/fit-profile/definitions";
import {
  formatStored,
  fromStored,
  toStored,
} from "../src/lib/fit-profile/units";
import {
  measurementSchema,
  profileSchema,
} from "../src/lib/fit-profile/validation";

test("converts inches and pounds to the stored units", () => {
  expect(toStored(70, "length", "imperial")).toBe(177.8);
  expect(toStored(154, "weight", "imperial")).toBe(69.85);
  expect(toStored(97.5, "length", "metric")).toBe(97.5);
});

test("every tenth of an inch or pound survives saving and loading", () => {
  for (let tenths = 100; tenths <= 6600; tenths++) {
    const value = tenths / 10;
    for (const kind of ["length", "weight"] as const) {
      const stored = toStored(value, kind, "imperial");
      expect(fromStored(stored, kind, "imperial")).toBe(value);
    }
  }
});

test("shows the unit next to the value", () => {
  expect(formatStored(97.5, "length", "metric")).toBe("97.5 cm");
  expect(formatStored(97.79, "length", "imperial")).toBe("38.5 in");
});

test("accepts a decimal comma and a decimal point", () => {
  const schema = measurementSchema("chest", "metric");
  for (const value of ["97,5", "97.5", " 97.5 "]) {
    const result = schema.parse({ value, confidence: "high" });
    expect(result.value).toBe(97.5);
  }
});

for (const value of ["", "abc", "-97", "0", "9", "500", "1e2", "97.555"]) {
  test(`rejects "${value}" as a chest measurement`, () => {
    const result = measurementSchema("chest", "metric").safeParse({
      value,
      confidence: "high",
    });
    expect(result.success).toBe(false);
  });
}

test("reads limits in the units the visitor uses", () => {
  const schema = measurementSchema("chest", "imperial");
  expect(schema.safeParse({ value: "38.5", confidence: "low" }).success).toBe(
    true,
  );
  // 97.5 inches is what happens when centimetres are typed by mistake.
  expect(schema.safeParse({ value: "97.5", confidence: "low" }).success).toBe(
    false,
  );
});

test("accepts the limits that the error message names", () => {
  for (const units of ["metric", "imperial"] as const) {
    const shown = (value: number, kind: "length" | "weight" = "length") =>
      String(fromStored(value, kind, units));

    for (const type of measurementTypes) {
      const { min, max } = measurements[type];
      const schema = measurementSchema(type, units);
      const save = (value: string) =>
        schema.safeParse({ value, confidence: "high" });
      for (const limit of [min, max]) {
        const value = save(shown(limit)).data?.value;
        expect(value).toBeGreaterThanOrEqual(min);
        expect(value).toBeLessThanOrEqual(max);
      }
      const step = (value: number, by: number) =>
        (Number(shown(value)) + by).toFixed(1);
      expect(save(step(min, -0.1)).success).toBe(false);
      expect(save(step(max, 0.1)).success).toBe(false);
    }

    // The database refuses anything outside of these exact limits.
    for (const end of ["min", "max"] as const) {
      const saved = profileSchema(units).parse({
        displayName: "",
        height: shown(heightRange[end]),
        weight: shown(weightRange[end], "weight"),
        preferredFit: "",
        preferredComfort: "",
      });
      for (const [value, { min, max }] of [
        [saved.height, heightRange],
        [saved.weight, weightRange],
      ] as const) {
        expect(value).toBeGreaterThanOrEqual(min);
        expect(value).toBeLessThanOrEqual(max);
      }
    }
  }
});

test("empty profile fields are stored as unknown, not as zero", () => {
  const empty = {
    displayName: " ",
    height: "",
    weight: "",
    preferredFit: "",
    preferredComfort: "",
  };
  expect(profileSchema("metric").parse(empty)).toEqual({
    displayName: null,
    height: null,
    weight: null,
    preferredFit: null,
    preferredComfort: null,
  });
});

test("app limits stay inside the database limits", () => {
  for (const { min, max } of Object.values(measurements)) {
    expect(min).toBeGreaterThanOrEqual(10);
    expect(max).toBeLessThanOrEqual(250);
  }
});

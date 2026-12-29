import { z } from "zod";
import {
  confidenceLevels,
  heightRange,
  measurements,
  measurementTypes,
  preferredComforts,
  preferredFits,
  weightRange,
} from "@/lib/fit-profile/definitions";
import {
  formatStored,
  fromStored,
  toStored,
  unitSystems,
  type Quantity,
  type UnitSystem,
} from "@/lib/fit-profile/units";

const keysOf = <T extends Record<string, string>>(options: T) =>
  Object.keys(options) as [keyof T & string, ...(keyof T & string)[]];

/** An empty choice or field means "not provided", never zero. */
const emptyToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

/**
 * Reads "97,5" and "97.5" alike and returns the value in stored units. The
 * limits count as the visitor sees them. In inches and pounds they are rounded,
 * so a value that ends up just outside is stored as the exact limit.
 */
function quantity(
  kind: Quantity,
  units: UnitSystem,
  range: { min: number; max: number },
) {
  const message = `Enter a number between ${formatStored(range.min, kind, units)} and ${formatStored(range.max, kind, units)}.`;
  return z
    .string({ error: message })
    .trim()
    .regex(/^\d{1,3}([.,]\d{1,2})?$/, message)
    .transform((text) => Number(text.replace(",", ".")))
    .refine(
      (value) =>
        value >= fromStored(range.min, kind, units) &&
        value <= fromStored(range.max, kind, units),
      message,
    )
    .transform((value) =>
      Math.min(Math.max(toStored(value, kind, units), range.min), range.max),
    );
}

export const unitsSchema = z.object({ units: z.enum(unitSystems) });

export const profileSchema = (units: UnitSystem) =>
  z.object({
    displayName: z.preprocess(
      emptyToNull,
      z.string().trim().max(80, "Use at most 80 characters.").nullable(),
    ),
    height: z.preprocess(
      emptyToNull,
      quantity("length", units, heightRange).nullable(),
    ),
    weight: z.preprocess(
      emptyToNull,
      quantity("weight", units, weightRange).nullable(),
    ),
    preferredFit: z.preprocess(
      emptyToNull,
      z.enum(keysOf(preferredFits)).nullable(),
    ),
    preferredComfort: z.preprocess(
      emptyToNull,
      z.enum(keysOf(preferredComforts)).nullable(),
    ),
  });

export const measurementTypeSchema = z.object({
  type: z.enum(measurementTypes),
});

export const measurementSchema = (
  type: keyof typeof measurements,
  units: UnitSystem,
) =>
  z.object({
    value: quantity("length", units, measurements[type]),
    confidence: z.enum(keysOf(confidenceLevels), {
      error: "Choose how you measured.",
    }),
  });

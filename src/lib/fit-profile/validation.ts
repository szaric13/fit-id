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

/** Reads "97,5" and "97.5" alike and returns the value in stored units. */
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
    .transform((text) => toStored(Number(text.replace(",", ".")), kind, units))
    .refine((value) => value >= range.min && value <= range.max, message);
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

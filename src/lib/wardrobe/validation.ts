import { z } from "zod";
import { keysOf } from "@/lib/catalog/definitions";
import { fitOutcomes } from "@/lib/sizing/definitions";
import {
  wardrobeCategories,
  wardrobeStatuses,
} from "@/lib/wardrobe/definitions";

const DAY = 24 * 60 * 60 * 1000;

const emptyToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

const required = (max: number, message: string) =>
  z
    .string({ error: message })
    .trim()
    .min(1, message)
    .max(max, `Use at most ${max} characters.`);

const optional = (max: number) =>
  z.preprocess(
    (value) => emptyToNull(value) ?? null,
    z.string().trim().max(max, `Use at most ${max} characters.`).nullable(),
  );

/** `now` is passed in, so the rule about future dates can be tested. */
const commonFields = (now: Date) => ({
  status: z.enum(keysOf(wardrobeStatuses), { error: "Choose a status." }),
  fitFeedback: z.preprocess(
    (value) => emptyToNull(value) ?? null,
    z.enum(keysOf(fitOutcomes)).nullable(),
  ),
  purchasedAt: z.preprocess(
    (value) => emptyToNull(value) ?? null,
    z.iso
      .date("Enter a complete date.")
      .refine((date) => date >= "1950-01-01", "Enter a date after 1950.")
      // One day of room, because it is already tomorrow in some time zones.
      .refine(
        (date) => Date.parse(date) <= now.getTime() + DAY,
        "Enter a date that is not in the future.",
      )
      .nullable(),
  ),
  note: optional(500),
});

/** A piece from the catalog: only its size and color can be chosen. */
export const catalogPieceSchema = (now: Date) =>
  z.object({
    ...commonFields(now),
    variantId: z.uuid("Choose the size you have."),
  });

/** A piece that the user describes. */
export const ownPieceSchema = (now: Date) =>
  z.object({
    ...commonFields(now),
    name: required(200, "Enter a name for this piece."),
    brand: optional(100),
    category: z.enum(keysOf(wardrobeCategories), {
      error: "Choose a category.",
    }),
    size: required(20, "Enter the size."),
    color: optional(50),
  });

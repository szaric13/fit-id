import { z } from "zod";

const pageSchema = z.coerce.number().int().min(1).max(1000).catch(1);

/** Reads a page number from the address. Anything unusable means page 1. */
export const parsePage = (value: unknown) => pageSchema.parse(value);

/** First and last row of a page, as Supabase's `range` expects them. */
export const rowRange = (page: number, size: number) =>
  [(page - 1) * size, page * size - 1] as const;

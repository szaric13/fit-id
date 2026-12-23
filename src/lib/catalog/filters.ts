import { z } from "zod";
import {
  categories,
  cuts,
  departments,
  keysOf,
  markets,
  sortOptions,
} from "@/lib/catalog/definitions";

/** A missing or unusable value in the address means "no filter". */
const choice = <T extends object>(options: T) =>
  z.enum(keysOf(options)).optional().catch(undefined);
const shortText = z.string().trim().min(1).max(50).optional().catch(undefined);

const filtersSchema = z.object({
  market: z.enum(keysOf(markets)).catch("RS"),
  brand: shortText,
  department: choice(departments),
  category: choice(categories),
  cut: choice(cuts),
  size: shortText,
  color: shortText,
  maxPrice: z.coerce.number().positive().max(1e9).optional().catch(undefined),
  inStock: z
    .literal("1")
    .transform(() => true)
    .optional()
    .catch(undefined),
  sort: z.enum(keysOf(sortOptions)).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type CatalogFilters = z.infer<typeof filtersSchema>;
export type SearchParams = Record<string, string | string[] | undefined>;

export function parseFilters(params: SearchParams): CatalogFilters {
  return filtersSchema.parse(params);
}

/** Builds an address for the same results, with some filters changed. */
export function exploreHref(
  filters: CatalogFilters,
  changes: Partial<CatalogFilters> = {},
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, ...changes })) {
    if (value === undefined) continue;
    if (key === "page" && value === 1) continue;
    if (key === "sort" && value === "newest") continue;
    query.set(key, value === true ? "1" : String(value));
  }
  return `/app/explore?${query}`;
}

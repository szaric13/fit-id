import { parse } from "csv-parse/sync";
import { z } from "zod";
// Relative import with an extension: the import command runs in plain Node.
import {
  availabilities,
  categories,
  cuts,
  departments,
  garmentMeasurementTypes,
  keysOf,
  markets,
  stretchLevels,
  type GarmentMeasurement,
  type Market,
} from "./definitions.ts";

const MAX_ROWS = 20_000;

const emptyToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

const text = (max: number) =>
  z
    .string("is required")
    .trim()
    .min(1, "is required")
    .max(max, `must be at most ${max} characters`);

const choice = <T extends object>(options: T) =>
  z.enum(keysOf(options), {
    error: `must be one of: ${Object.keys(options).join(", ")}`,
  });

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(emptyToNull, schema.nullable());

const httpsUrl = z.url({
  protocol: /^https$/,
  error: "must be a full https:// address",
});

const decimal = (message: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,10}(\.\d{1,2})?$/, message)
    .transform(Number);

const centimetres = decimal(
  "must be centimetres with a decimal point, such as 97.5",
).refine((value) => value >= 5 && value <= 300, "must be from 5 to 300 cm");

const productColumns = {
  external_id: text(100),
  market: choice(markets),
  name: text(200),
  description: optional(text(5000)),
  category: choice(categories),
  department: choice(departments),
  cut: optional(choice(cuts)),
  material: optional(text(300)),
  stretch: optional(choice(stretchLevels)),
  product_url: optional(httpsUrl),
  image_url: optional(httpsUrl),
  image_alt: optional(text(300)),
  image_rights: optional(text(300)),
  // Showing an image and processing it with AI are separate permissions.
  image_try_on: z.preprocess(
    (value) => emptyToNull(value) ?? "no",
    z.enum(["yes", "no"], { error: "must be yes or no" }),
  ),
  source_updated_at: optional(
    z.iso.datetime({
      offset: true,
      error: "must be a date and time such as 2026-12-23T10:00:00Z",
    }),
  ),
};

const variantColumns = {
  sku: text(100),
  size: text(20),
  color: optional(text(50)),
  price: optional(decimal("must be a number such as 4990 or 49.90")),
  currency: optional(text(3)),
  // An empty cell means the source said nothing, which is not "in stock".
  availability: z.preprocess(
    (value) => emptyToNull(value) ?? "unknown",
    choice(availabilities),
  ),
};

const measurementColumns = Object.fromEntries(
  garmentMeasurementTypes.map((type) => [`${type}_cm`, optional(centimetres)]),
) as Record<
  `${GarmentMeasurement}_cm`,
  ReturnType<typeof optional<typeof centimetres>>
>;

const rowSchema = z
  .object({ ...productColumns, ...variantColumns, ...measurementColumns })
  .superRefine((row, context) => {
    const report = (column: string, message: string) =>
      context.addIssue({ code: "custom", path: [column], message });

    if ((row.price === null) !== (row.currency === null)) {
      report("price", "and currency must be filled in together");
    }
    const { currency } = markets[row.market];
    if (row.currency !== null && row.currency !== currency) {
      report("currency", `must be ${currency} for market ${row.market}`);
    }
    if (row.image_url === null && row.image_try_on === "yes") {
      report("image_try_on", "needs an image_url");
    }
    if (row.image_url !== null) {
      if (row.image_alt === null)
        report("image_alt", "must describe the image");
      if (row.image_rights === null) {
        report("image_rights", "must say who permits FIT ID to show the image");
      }
    }
  });

type Row = z.infer<typeof rowSchema>;

const requiredColumns = [
  "external_id",
  "market",
  "name",
  "category",
  "department",
  "sku",
  "size",
];
const knownColumns = Object.keys(rowSchema.shape);

export type CatalogVariant = {
  sku: string;
  size: string;
  color: string | null;
  price: number | null;
  currency: string | null;
  availability: keyof typeof availabilities;
  position: number;
  measurements: Partial<Record<GarmentMeasurement, number>>;
};

export type CatalogProduct = {
  externalId: string;
  name: string;
  description: string | null;
  category: string;
  department: string;
  cut: string | null;
  material: string | null;
  stretch: string | null;
  productUrl: string | null;
  sourceUpdatedAt: string | null;
  images: {
    url: string;
    alt: string;
    rights: string;
    allowsTryOn: boolean;
  }[];
  variants: CatalogVariant[];
};

/** `line` is the line in the file, counting the header as line 1. */
export type CsvError = { line: number; message: string };

export type CatalogCsv =
  | { ok: true; market: Market; products: CatalogProduct[] }
  | { ok: false; errors: CsvError[] };

const failed = (...errors: CsvError[]): CatalogCsv => ({ ok: false, errors });

function checkHeader(header: string[]) {
  const errors: string[] = [];
  for (const column of requiredColumns) {
    if (!header.includes(column)) errors.push(`Missing column "${column}".`);
  }
  // A misspelled column would otherwise be dropped without anyone noticing.
  for (const column of header) {
    if (!knownColumns.includes(column)) {
      errors.push(`Unknown column "${column}".`);
    }
  }
  if (new Set(header).size !== header.length) {
    errors.push("A column appears more than once.");
  }
  return errors;
}

function toProduct(row: Row): CatalogProduct {
  return {
    externalId: row.external_id,
    name: row.name,
    description: row.description,
    category: row.category,
    department: row.department,
    cut: row.cut,
    material: row.material,
    stretch: row.stretch,
    productUrl: row.product_url,
    sourceUpdatedAt: row.source_updated_at,
    images:
      row.image_url && row.image_alt && row.image_rights
        ? [
            {
              url: row.image_url,
              alt: row.image_alt,
              rights: row.image_rights,
              allowsTryOn: row.image_try_on === "yes",
            },
          ]
        : [],
    variants: [],
  };
}

function toVariant(row: Row, position: number): CatalogVariant {
  const measurements: CatalogVariant["measurements"] = {};
  for (const type of garmentMeasurementTypes) {
    const value = row[`${type}_cm`];
    if (value !== null) measurements[type] = value;
  }
  const { sku, size, color, price, currency, availability } = row;
  return {
    sku,
    size,
    color,
    price,
    currency,
    availability,
    position,
    measurements,
  };
}

/**
 * Reads a catalog file with one row per size and color. The file is accepted
 * only as a whole: any invalid row is reported and nothing is returned.
 */
export function parseCatalogCsv(content: string): CatalogCsv {
  let records: string[][];
  try {
    records = parse(content, {
      bom: true,
      skip_empty_lines: true,
      // The line number travels with each row as its first cell.
      on_record: (cells: string[], { lines }) => [String(lines), ...cells],
    });
  } catch (error) {
    const line = (error as { lines?: number }).lines ?? 1;
    return failed({
      line,
      message: `Not a valid CSV: ${(error as Error).message}`,
    });
  }

  const [first, ...rows] = records;
  if (!first || rows.length === 0) {
    return failed({ line: 1, message: "The file has no products." });
  }
  if (rows.length > MAX_ROWS) {
    return failed({
      line: 1,
      message: `Use at most ${MAX_ROWS} rows per file.`,
    });
  }
  const header = first.slice(1).map((cell) => cell.trim());
  const headerErrors = checkHeader(header);
  if (headerErrors.length > 0) {
    return failed(...headerErrors.map((message) => ({ line: 1, message })));
  }

  const errors: CsvError[] = [];
  const products = new Map<
    string,
    { line: number; details: string; product: CatalogProduct }
  >();
  const skus = new Map<string, number>();
  let market: Market | undefined;

  for (const [lineCell, ...cells] of rows) {
    const line = Number(lineCell);
    const blank = Object.fromEntries(
      knownColumns.map((column) => [column, ""]),
    );
    const parsed = rowSchema.safeParse({
      ...blank,
      ...Object.fromEntries(header.map((column, i) => [column, cells[i]])),
    });
    if (!parsed.success) {
      for (const { path, message } of parsed.error.issues) {
        errors.push({ line, message: `${path.join(".")} ${message}` });
      }
      continue;
    }
    const row = parsed.data;

    market ??= row.market;
    if (row.market !== market) {
      errors.push({ line, message: `market must be ${market} in every row` });
    }

    const product = toProduct(row);
    const details = JSON.stringify(product);
    const known = products.get(row.external_id);
    if (known && known.details !== details) {
      errors.push({
        line,
        message: `describes product "${row.external_id}" differently than line ${known.line}`,
      });
      continue;
    }
    const entry = known ?? { line, details, product };
    products.set(row.external_id, entry);

    const skuKey = JSON.stringify([row.external_id, row.sku]);
    const earlier = skus.get(skuKey);
    if (earlier) {
      errors.push({
        line,
        message: `repeats sku "${row.sku}" from line ${earlier}`,
      });
      continue;
    }
    skus.set(skuKey, line);
    entry.product.variants.push(toVariant(row, entry.product.variants.length));
  }

  if (errors.length > 0 || !market) return failed(...errors);
  return {
    ok: true,
    market,
    products: [...products.values()].map(({ product }) => product),
  };
}

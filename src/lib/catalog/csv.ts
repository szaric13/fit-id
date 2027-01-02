import { CsvError as ParseError, parse } from "csv-parse/sync";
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

/** Ignores how a word is written, so "In stock" is read as "in_stock". */
const plain = (value: string) => value.toLowerCase().replace(/[\s_-]/g, "");

const choice = <T extends object>(options: T) =>
  z.preprocess(
    (value) =>
      Object.keys(options).find(
        (key) => plain(key) === plain(String(value ?? "")),
      ) ?? value,
    z.enum(keysOf(options), {
      error: `must be one of: ${Object.keys(options).join(", ")}`,
    }),
  );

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
  "must be centimetres with a decimal point and without a unit, such as 97.5",
).refine(
  (value) => value >= 5 && value <= 300,
  "must be from 5 to 300 cm, so check that it is not in millimetres",
);

/**
 * No adult garment is narrower than this all the way around. A smaller number
 * was almost certainly measured across a garment that lies flat.
 */
const smallestGirths: Partial<Record<GarmentMeasurement, number>> = {
  chest: 60,
  waist: 45,
  hips: 60,
  thigh: 30,
};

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
  price: optional(
    decimal(
      "must be a number without a currency or thousands separator, such as 4990 or 49.90",
    ),
  ),
  currency: z.preprocess(
    (value) => (typeof value === "string" ? value.toUpperCase() : value),
    optional(text(3)),
  ),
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
    for (const [type, smallest] of Object.entries(smallestGirths)) {
      const value = row[`${type as GarmentMeasurement}_cm`];
      if (value !== null && value < smallest) {
        report(
          `${type}_cm`,
          "is too small for the full way around, so multiply it by 2 if the garment was measured flat",
        );
      }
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
const productKeys = Object.keys(
  productColumns,
) as (keyof typeof productColumns)[];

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

/** The known column that a wrong name most likely stands for. */
function similarColumn(column: string) {
  const name = plain(column);
  return knownColumns.find(
    (known) => name.length > 2 && plain(known).startsWith(name),
  );
}

function checkHeader(header: string[]) {
  const errors: string[] = [];
  for (const column of requiredColumns) {
    if (!header.includes(column)) errors.push(`Missing column "${column}".`);
  }
  // A misspelled column would otherwise be dropped without anyone noticing.
  for (const column of header) {
    if (!column || knownColumns.includes(column)) continue;
    const similar = similarColumn(column);
    errors.push(
      `Unknown column "${column}". ${similar ? `Did you mean "${similar}"?` : "Remove it or correct its name."}`,
    );
  }
  const named = header.filter(Boolean);
  if (new Set(named).size !== named.length) {
    errors.push("A column appears more than once.");
  }
  return errors;
}

/** Excel separates cells by what the language of the computer prefers. */
function findDelimiter(content: string) {
  const [firstLine] = content.split("\n", 1);
  const columnsWith = (delimiter: string) =>
    firstLine.split(delimiter).length;
  return [",", ";", "\t"].reduce((best, delimiter) =>
    columnsWith(delimiter) > columnsWith(best) ? delimiter : best,
  );
}

const SAVE_AS = 'In Excel, choose "Save As" and then "CSV UTF-8".';

/** Reads the bytes of a file, and refuses those that would lose letters. */
export function decodeCsv(
  bytes: Uint8Array,
): { ok: true; content: string } | { ok: false; message: string } {
  // Every Excel workbook is a zip file, which starts with these letters.
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03) {
    return { ok: false, message: `This is an Excel workbook. ${SAVE_AS}` };
  }
  try {
    const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { ok: true, content };
  } catch {
    return {
      ok: false,
      message: `The file is not in UTF-8, so letters such as š and ž would be lost. ${SAVE_AS}`,
    };
  }
}

/** Says what was found, because the line alone can hold thirty cells. */
const found = (value: string | undefined) =>
  value?.trim() ? ` (found "${value.trim().slice(0, 60)}")` : "";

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
      delimiter: findDelimiter(content),
      // Spreadsheets leave empty rows behind, with a separator in each.
      skip_empty_lines: true,
      skip_records_with_empty_values: true,
      // Checked below, where the message can say what to do.
      relax_column_count: true,
      // The line number travels with each row as its first cell.
      on_record: (cells: string[], { lines }) => [String(lines), ...cells],
    });
  } catch (error) {
    const { code, lines } = error as ParseError & { lines?: number };
    const message = code?.includes("QUOTE")
      ? 'a quotation mark is in the wrong place. Put the whole cell in quotes and double the ones inside, such as "Shirt ""A""".'
      : (error as Error).message;
    return failed({ line: lines ?? 1, message: `Not a valid CSV: ${message}` });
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
  const header = first.slice(1).map((cell) => cell.trim().toLowerCase());
  const headerErrors = checkHeader(header);
  if (headerErrors.length > 0) {
    return failed(...headerErrors.map((message) => ({ line: 1, message })));
  }

  const errors: CsvError[] = [];
  const products = new Map<
    string,
    { line: number; row: Row; product: CatalogProduct }
  >();
  const skus = new Map<string, number>();
  const sizes = new Map<string, number>();
  let market: Market | undefined;

  for (const [lineCell, ...cells] of rows) {
    const line = Number(lineCell);
    const report = (message: string) => errors.push({ line, message });
    const extra = cells.findIndex((cell, i) => !header[i] && cell.trim());
    if (cells.length < header.length || extra >= 0) {
      report(
        cells.length === header.length
          ? `column ${extra + 1} has no name in the first line`
          : `has ${cells.length} cells instead of ${header.length}. Put text that contains a separator in quotes, and write numbers with a decimal point.`,
      );
      continue;
    }
    if (cells.some((cell) => cell.includes("\uFFFD"))) {
      report(
        `contains letters that were lost when the file was saved. ${SAVE_AS}`,
      );
      continue;
    }
    const blank = Object.fromEntries(
      knownColumns.map((column) => [column, ""]),
    );
    const values: Record<string, string> = {
      ...blank,
      ...Object.fromEntries(
        header.flatMap((column, i) => (column ? [[column, cells[i]]] : [])),
      ),
    };
    const parsed = rowSchema.safeParse(values);
    if (!parsed.success) {
      for (const { path, message } of parsed.error.issues) {
        const column = path.join(".");
        report(`${column} ${message}${found(values[column])}`);
      }
      continue;
    }
    const row = parsed.data;

    market ??= row.market;
    if (row.market !== market) {
      report(
        `market must be ${market} in every row, so use one file per market`,
      );
    }

    const known = products.get(row.external_id);
    const different = known
      ? productKeys.filter((key) => known.row[key] !== row[key])
      : [];
    if (known && different.length > 0) {
      report(
        `describes product "${row.external_id}" differently than line ${known.line}. Use the same ${different.join(", ")}, or another external_id.`,
      );
      continue;
    }
    const entry = known ?? { line, row, product: toProduct(row) };
    products.set(row.external_id, entry);

    const skuKey = JSON.stringify([row.external_id, row.sku]);
    const sameSku = skus.get(skuKey);
    if (sameSku) {
      report(
        `repeats sku "${row.sku}" from line ${sameSku}. Each size and color needs its own.`,
      );
      continue;
    }
    skus.set(skuKey, line);
    const sizeKey = JSON.stringify([row.external_id, row.size, row.color]);
    const sameSize = sizes.get(sizeKey);
    if (sameSize) {
      report(
        `repeats size "${row.size}"${row.color ? ` in ${row.color}` : ""} from line ${sameSize}. Remove one of them, or correct the size or color.`,
      );
      continue;
    }
    sizes.set(sizeKey, line);
    entry.product.variants.push(toVariant(row, entry.product.variants.length));
  }

  if (errors.length > 0 || !market) return failed(...errors);
  return {
    ok: true,
    market,
    products: [...products.values()].map(({ product }) => product),
  };
}

/**
 * Imports a catalog CSV for one brand. See docs/CATALOG.md.
 *
 *   npm run catalog:import -- <brand-slug> <file.csv> [--dry-run] [--complete]
 *
 * --dry-run   only checks the file
 * --complete  the file is the brand's whole catalog for that market, so
 *             products that are missing from it are hidden
 */
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { decodeCsv, parseCatalogCsv } from "../src/lib/catalog/csv.ts";
import type { Database } from "../src/lib/supabase/database.types.ts";

const MAX_REPORTED_ERRORS = 50;

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    "dry-run": { type: "boolean", default: false },
    complete: { type: "boolean", default: false },
  },
});
const [brand, file] = positionals;
if (!brand || !file || positionals.length > 2) {
  stop(
    "Usage: npm run catalog:import -- <brand-slug> <file.csv> [--dry-run] [--complete]",
  );
}

const bytes = await readFile(file).catch(() => stop(`Cannot read ${file}.`));
const decoded = decodeCsv(bytes);
if (!decoded.ok) stop(`${decoded.message} Nothing was imported.`);
const catalog = parseCatalogCsv(decoded.content);
if (!catalog.ok) {
  for (const { line, message } of catalog.errors.slice(
    0,
    MAX_REPORTED_ERRORS,
  )) {
    console.error(`Line ${line}: ${message}`);
  }
  stop(`\n${catalog.errors.length} problem(s) found. Nothing was imported.`);
}

const { market, products } = catalog;
if (options["dry-run"]) {
  console.log(
    `${file} is valid: ${products.length} products for market ${market}. Nothing was imported.`,
  );
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  stop(
    "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.import. See docs/CATALOG.md.",
  );
}

const supabase = createClient<Database>(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
console.log(`Importing into ${new URL(url).host}`);

const startedAt = new Date().toISOString();
const { data, error } = await supabase.rpc("import_catalog", {
  p_brand: brand,
  p_market: market,
  p_products: products,
  p_deactivate_missing: options.complete,
});

if (error) {
  // The failed import was rolled back, so its record is written separately.
  const { data: row } = await supabase
    .from("brands")
    .select("id")
    .eq("slug", brand)
    .maybeSingle();
  const { error: logError } = await supabase.from("sync_jobs").insert({
    brand_id: row?.id ?? null,
    market,
    source: "csv",
    status: "failed",
    error_summary: error.message.slice(0, 2000),
    started_at: startedAt,
  });
  if (logError) console.error("The failure could not be recorded either.");
  stop(`Import failed, nothing was changed: ${error.message}`);
}

const counts = data as Record<"products" | "variants" | "deactivated", number>;
console.log(
  `Imported ${counts.products} products with ${counts.variants} sizes for market ${market}. Hidden: ${counts.deactivated}.`,
);

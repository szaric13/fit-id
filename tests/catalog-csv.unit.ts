import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { parseCatalogCsv } from "../src/lib/catalog/csv";
import { exploreHref, parseFilters } from "../src/lib/catalog/filters";
import { compareSizes } from "../src/lib/catalog/size-order";

const base: Record<string, string> = {
  external_id: "p1",
  market: "RS",
  name: "Shirt",
  category: "shirts",
  department: "men",
  sku: "p1-m",
  size: "M",
};

/** Builds a file from rows that differ from a valid one only as stated. */
function csv(...changes: Record<string, string>[]) {
  const columns = [
    ...new Set([base, ...changes].flatMap((row) => Object.keys(row))),
  ];
  const lines = changes.map((change) =>
    columns
      .map(
        (c) => `"${({ ...base, ...change }[c] ?? "").replaceAll('"', '""')}"`,
      )
      .join(","),
  );
  return [columns.join(","), ...lines].join("\n");
}

function errorsOf(content: string) {
  const result = parseCatalogCsv(content);
  return result.ok ? [] : result.errors;
}

test("groups rows into products and keeps the order of sizes", () => {
  const result = parseCatalogCsv(
    csv(
      { sku: "s", size: "S", chest_cm: "96" },
      { sku: "m", size: "M", chest_cm: "100.5" },
      { external_id: "p2", name: "Coat, long" },
    ),
  );
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  expect(result.products).toHaveLength(2);
  expect(result.products[0].variants).toMatchObject([
    { sku: "s", position: 0, measurements: { chest: 96 } },
    { sku: "m", position: 1, measurements: { chest: 100.5 } },
  ]);
  expect(result.products[1].name).toBe("Coat, long");
});

test("missing values stay unknown and are never guessed", () => {
  const result = parseCatalogCsv(csv({ chest_cm: "", price: "" }));
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  expect(result.products[0].images).toEqual([]);
  expect(result.products[0].variants[0]).toMatchObject({
    availability: "unknown",
    price: null,
    currency: null,
    measurements: {},
  });
});

for (const [name, change, message] of [
  ["empty name", { name: " " }, "name is required"],
  ["unknown category", { category: "hats" }, "category must be one of"],
  ["unknown market", { market: "XX" }, "market must be one of"],
  ["insecure link", { product_url: "http://a.com" }, "product_url must be"],
  ["script link", { product_url: "javascript:alert(1)" }, "product_url must"],
  ["price without currency", { price: "10" }, "price and currency"],
  ["foreign currency", { price: "10", currency: "EUR" }, "must be RSD"],
  ["negative price", { price: "-1", currency: "RSD" }, "price must be"],
  ["decimal comma", { chest_cm: "97,5" }, "chest_cm must be centimetres"],
  ["millimetres", { chest_cm: "975" }, "chest_cm must be from 5 to 300"],
  ["unclear stock", { availability: "yes" }, "availability must be one of"],
  ["try-on without image", { image_try_on: "yes" }, "image_try_on needs an"],
  ["unclear try-on", { image_try_on: "true" }, "image_try_on must be yes or"],
  [
    "image without rights",
    { image_url: "https://a.com/a.jpg", image_alt: "Shirt" },
    "image_rights must say",
  ],
] as [string, Record<string, string>, string][]) {
  test(`reports the line of a row with ${name}`, () => {
    const errors = errorsOf(csv({ sku: "ok" }, change));
    expect(errors).toHaveLength(1);
    expect(errors[0].line).toBe(3);
    expect(errors[0].message).toContain(message);
  });
}

test("reports every problem at once", () => {
  expect(
    errorsOf(csv({ name: "", category: "hats" }, { size: "" })),
  ).toHaveLength(3);
});

test("reports rows that contradict each other", () => {
  const messages = errorsOf(
    csv(
      { sku: "a" },
      { sku: "a" },
      { sku: "b", name: "Other name" },
      { sku: "c", external_id: "p2", market: "ES" },
    ),
  ).map(({ line, message }) => `${line}: ${message}`);
  expect(messages).toEqual([
    '3: repeats sku "a" from line 2',
    '4: describes product "p1" differently than line 2',
    "5: market must be RS in every row",
  ]);
});

test("reports unusable headers and files", () => {
  expect(errorsOf(csv({ chest: "97" }))[0].message).toBe(
    'Unknown column "chest".',
  );
  expect(errorsOf("name,size\nShirt,M")[0].message).toContain("Missing column");
  expect(errorsOf("")[0].message).toBe("The file has no products.");
  expect(errorsOf('a,b\n"1,2')[0].message).toContain("Not a valid CSV");
  expect(errorsOf("a,b\n1,2,3")[0].message).toContain("Not a valid CSV");
});

test("the demo files are valid", () => {
  for (const file of [
    "demo-atelier-rs",
    "demo-atelier-es",
    "demo-studio-rs",
    "demo-try-on-rs",
  ]) {
    const content = readFileSync(`data/demo/${file}.csv`, "utf8");
    expect(errorsOf(content)).toEqual([]);
  }
});

test("unusable filters in the address are ignored", () => {
  const filters = parseFilters({
    market: "XX",
    category: ["a", "b"],
    maxPrice: "abc",
    page: "-4",
    size: "",
    color: "Black",
  });
  expect(filters).toMatchObject({ market: "RS", page: 1, color: "Black" });
  expect(exploreHref(filters)).toBe("/app/explore?market=RS&color=Black");
});

test("sizes are listed from small to large", () => {
  const sizes = ["38", "XL", "S", "One size", "36", "XS", "M"];
  expect(sizes.sort(compareSizes)).toEqual([
    "XS",
    "S",
    "M",
    "XL",
    "36",
    "38",
    "One size",
  ]);
});

test("processing an image needs its own permission", () => {
  const image = {
    image_url: "https://a.com/a.jpg",
    image_alt: "Shirt",
    image_rights: "Permitted by A",
  };
  const allowed = (changes: Record<string, string>) => {
    const result = parseCatalogCsv(csv({ ...image, ...changes }));
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.products[0].images[0].allowsTryOn;
  };
  expect(allowed({})).toBe(false);
  expect(allowed({ image_try_on: "no" })).toBe(false);
  expect(allowed({ image_try_on: "yes" })).toBe(true);
});

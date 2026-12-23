import { expect, test } from "@playwright/test";
import { priceLabel } from "../src/lib/catalog/format-price";
import { parsePage, rowRange } from "../src/lib/pagination";
import {
  catalogPieceSchema,
  ownPieceSchema,
} from "../src/lib/wardrobe/validation";

const now = new Date("2026-12-23T12:00:00Z");
const piece = {
  name: " Denim jacket ",
  brand: "",
  category: "outerwear",
  size: "M",
  color: "",
  status: "owned",
  purchasedAt: "",
  fitFeedback: "",
  note: "",
};
const errorsFor = (changes: Record<string, string>) => {
  const result = ownPieceSchema(now).safeParse({ ...piece, ...changes });
  return result.success ? [] : result.error.issues.map(({ path }) => path[0]);
};

test("empty optional fields are stored as unknown", () => {
  expect(ownPieceSchema(now).parse(piece)).toEqual({
    name: "Denim jacket",
    brand: null,
    category: "outerwear",
    size: "M",
    color: null,
    status: "owned",
    purchasedAt: null,
    fitFeedback: null,
    note: null,
  });
});

test("names the field that has to be corrected", () => {
  expect(errorsFor({ name: "  " })).toEqual(["name"]);
  expect(errorsFor({ size: "" })).toEqual(["size"]);
  expect(errorsFor({ category: "hats" })).toEqual(["category"]);
  expect(errorsFor({ status: "sold" })).toEqual(["status"]);
  expect(errorsFor({ fitFeedback: "great" })).toEqual(["fitFeedback"]);
  expect(errorsFor({ note: "a".repeat(501) })).toEqual(["note"]);
  const catalogPiece = catalogPieceSchema(now).safeParse({
    ...piece,
    variantId: "",
  });
  expect(catalogPiece.error?.issues[0].path).toEqual(["variantId"]);
});

test("a purchase date is real and not in the future", () => {
  for (const purchasedAt of ["2026-12-23", "2026-12-24", "1950-01-01"]) {
    expect(errorsFor({ purchasedAt })).toEqual([]);
  }
  for (const purchasedAt of ["2026-12-25", "1949-12-31", "2026-02-30", "x"]) {
    expect(errorsFor({ purchasedAt })).toContain("purchasedAt");
  }
});

test("page numbers from the address are safe to use", () => {
  expect([undefined, "", "0", "-1", "1.5", "x", "3"].map(parsePage)).toEqual([
    1, 1, 1, 1, 1, 1, 3,
  ]);
  expect(rowRange(2, 24)).toEqual([24, 47]);
});

test("a price label uses the lowest known price", () => {
  const price = (value: number | null) => ({
    price: value,
    currency: value === null ? null : "EUR",
  });
  expect(priceLabel([price(50), price(40)])).toBe("From €40");
  expect(priceLabel([price(50), price(null), price(50)])).toBe("€50");
  expect(priceLabel([price(null)])).toBe("Price not supplied");
});

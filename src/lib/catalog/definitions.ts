/** Each market has one currency, so prices inside a market can be compared. */
export const markets = {
  RS: { label: "Serbia", currency: "RSD" },
  ES: { label: "Spain", currency: "EUR" },
} as const;

export const categories = {
  outerwear: "Outerwear",
  knitwear: "Knitwear",
  shirts: "Shirts",
  tshirts: "T-shirts",
  dresses: "Dresses",
  trousers: "Trousers",
  shoes: "Shoes",
} as const;

export const departments = {
  women: "Women",
  men: "Men",
  unisex: "Unisex",
} as const;

export const cuts = {
  slim: "Slim",
  regular: "Regular",
  relaxed: "Relaxed",
  oversized: "Oversized",
} as const;

export const stretchLevels = {
  none: "None",
  low: "Low",
  medium: "Medium",
  high: "High",
} as const;

export const availabilities = {
  in_stock: "In stock",
  out_of_stock: "Out of stock",
  unknown: "Stock unknown",
} as const;

/** Finished garment measurements. Girths are the full way around, not flat. */
export const garmentMeasurements = {
  chest: "Chest",
  waist: "Waist",
  hips: "Hips",
  shoulder_width: "Shoulders",
  sleeve_length: "Sleeve",
  neck: "Neck",
  inseam: "Inseam",
  thigh: "Thigh",
  length: "Length",
} as const;

export const sortOptions = {
  newest: "Newest",
  price_asc: "Price, low to high",
  price_desc: "Price, high to low",
} as const;

export type Market = keyof typeof markets;
export type Category = keyof typeof categories;
export type GarmentMeasurement = keyof typeof garmentMeasurements;

export const garmentMeasurementTypes = Object.keys(
  garmentMeasurements,
) as GarmentMeasurement[];

/** Object keys as the non-empty tuple that zod enums need. */
export const keysOf = <T extends object>(options: T) =>
  Object.keys(options) as [keyof T & string, ...(keyof T & string)[]];

import type { Category, cuts } from "@/lib/catalog/definitions";

export type LiveCategory = Exclude<Category, "shoes">;

/** Measurements in centimetres. Missing ones fall back to the cut. */
export type LiveGarment = {
  category: LiveCategory;
  cut: keyof typeof cuts | null;
  chest?: number;
  hips?: number;
  length?: number;
};
export type LiveBody = {
  chest?: number;
  hips?: number;
  shoulder_width?: number;
};

/** How wide each cut is drawn, compared with the body. */
const cutWidths = { slim: 1.02, regular: 1.1, relaxed: 1.2, oversized: 1.34 };

/** Length from the shoulders, where 1 reaches the hip joints. */
export const usualLengths: Record<LiveCategory, number> = {
  tshirts: 1.24,
  shirts: 1.32,
  knitwear: 1.18,
  outerwear: 1.95,
  dresses: 2.3,
  trousers: 1,
};

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/** The drawn width: 1 follows the body closely, 1.3 is clearly loose. */
export function drawnWidth(garment: LiveGarment, body: LiveBody) {
  const [cloth, person] =
    garment.category === "trousers"
      ? [garment.hips, body.hips]
      : [garment.chest, body.chest];
  if (cloth && person) return clamp(cloth / person, 0.94, 1.5);
  return cutWidths[garment.cut ?? "regular"];
}

/**
 * The drawn length, in shoulder-to-hip distances. With the garment's length
 * and the visitor's shoulder width, centimetres can be turned into pixels.
 */
export function drawnLength(
  garment: LiveGarment,
  body: LiveBody,
  /** Shoulder joints apart, divided by shoulders to hips. */
  shoulderToTorso: number,
) {
  const usual = usualLengths[garment.category];
  if (!garment.length || !body.shoulder_width) return usual;
  // The joints lie a little inside the shoulder bones that the tape touches.
  const torsosPerCm = (shoulderToTorso * 1.12) / body.shoulder_width;
  return clamp(garment.length * torsosPerCm, usual * 0.8, usual * 1.25);
}

import type { cuts, Market } from "@/lib/catalog/definitions";
import type { LiveCategory } from "@/lib/live-try-on/fit";
import type { GarmentPhotoName } from "@/lib/live-try-on/garments";

/** The parts of a product that the live mirror needs in the browser. */
export type LiveProduct = {
  id: string;
  name: string;
  brand: string;
  isDemo: boolean;
  category: LiveCategory;
  cut: keyof typeof cuts | null;
  colors: string[];
  sizes: { label: string; chest?: number; hips?: number; length?: number }[];
  suggestedSize: string | null;
  /** The fabric picture for this kind of garment. */
  photo: GarmentPhotoName;
};

export const LIVE_MARKET: Market = "RS";

import type { StaticImageData } from "next/image";
import type { Garment } from "@/components/marketing/garment-drawing";

export type EditorialImageEntry = {
  /** Shown until a licensed photograph is added. */
  drawing: Garment;
  photo?: { src: StaticImageData; alt: string };
};

/** Every photograph on the site. Sources and licences: docs/IMAGE_CREDITS.md */
export const images = {
  hero: { drawing: "coat" },
  tryOn: { drawing: "shirt" },
  wardrobeCoat: { drawing: "coat" },
  wardrobeShirt: { drawing: "shirt" },
  wardrobeTrousers: { drawing: "trousers" },
  wardrobeShoes: { drawing: "shoes" },
} satisfies Record<string, EditorialImageEntry>;

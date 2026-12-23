import type { StaticImageData } from "next/image";

export type EditorialImageEntry = {
  /** Missing until a licensed photograph is added; a plain plate is shown. */
  src?: StaticImageData;
  alt: string;
};

/** Every photograph on the site. Sources and licences: docs/IMAGE_CREDITS.md */
export const images = {
  hero: { alt: "" },
  tryOn: { alt: "" },
  wardrobeCoat: { alt: "" },
  wardrobeShirt: { alt: "" },
  wardrobeTrousers: { alt: "" },
  wardrobeShoes: { alt: "" },
} satisfies Record<string, EditorialImageEntry>;

/** Raise this when the consent text changes, so that everyone is asked again. */
export const TRY_ON_TERMS_VERSION = "try-on-2026-12-24";

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Matches the deletion rules in the expired_try_on_files database function. */
export const PHOTO_DAYS = 30;
export const RESULT_DAYS = 7;

export type GarmentKind = "tops" | "bottoms" | "one-pieces";

const garmentKinds: Record<string, GarmentKind> = {
  outerwear: "tops",
  knitwear: "tops",
  shirts: "tops",
  tshirts: "tops",
  dresses: "one-pieces",
  trousers: "bottoms",
};

/** Undefined for categories that cannot be tried on, such as shoes. */
export const garmentKind = (category: string): GarmentKind | undefined =>
  garmentKinds[category];

type TryOnImage = { image_url: string; allows_try_on: boolean };

/** The first image that the source allows FIT ID to process, if any. */
export function tryOnImage(product: {
  category: string;
  product_images: TryOnImage[];
}) {
  if (!garmentKind(product.category)) return undefined;
  return product.product_images.find((image) => image.allows_try_on);
}

/** Why a picture could not be made, as stored with the session. */
export const tryOnErrors = {
  photo_unclear:
    "Your pose could not be recognised. Use a photo where you stand upright and your whole outfit is visible.",
  garment_unreadable:
    "The product image could not be used. This is not about your photo.",
  content_refused:
    "The service refused to process these images. Choose another photo or product.",
  provider_unavailable:
    "The service did not respond. Your photo is fine, so try again later.",
  timed_out: "The picture took too long and was stopped.",
} as const;

export type TryOnError = keyof typeof tryOnErrors;

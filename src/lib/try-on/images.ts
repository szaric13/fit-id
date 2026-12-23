import sharp from "sharp";
import { MAX_PHOTO_BYTES } from "@/lib/try-on/definitions";

const MAX_PIXELS = 50_000_000;
const FORMATS = ["jpeg", "png", "webp"];

/** Small enough for the storage bucket, large enough for any provider. */
const toJpeg = (input: Buffer) =>
  sharp(input, { limitInputPixels: MAX_PIXELS })
    // Applies the rotation that phones only note in the metadata.
    .autoOrient()
    .resize({
      width: 1200,
      height: 1800,
      fit: "inside",
      withoutEnlargement: true,
    })
    .flatten({ background: "#ffffff" })
    // Writing a new file leaves out location, device and other metadata.
    .jpeg({ quality: 88 })
    .toBuffer();

export type PreparedPhoto =
  | { ok: true; image: Buffer }
  | { ok: false; message: string };

const refuse = (message: string): PreparedPhoto => ({ ok: false, message });

/** Checks what the file really is, whatever its name and type claim. */
export async function preparePhoto(
  file: FormDataEntryValue | null,
): Promise<PreparedPhoto> {
  if (!(file instanceof File) || file.size === 0) {
    return refuse("Choose a photo.");
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return refuse("Choose a photo of at most 8 MB.");
  }

  const input = Buffer.from(await file.arrayBuffer());
  const unreadable = "Choose a JPG, PNG or WebP photo.";
  try {
    const metadata = await sharp(input, {
      limitInputPixels: MAX_PIXELS,
    }).metadata();
    if (!FORMATS.includes(metadata.format ?? "")) return refuse(unreadable);

    const { width = 0, height = 0 } = metadata.autoOrient ?? metadata;
    if (height <= width) {
      return refuse("Choose an upright photo, taller than it is wide.");
    }
    if (width < 480 || height < 720) {
      return refuse("Choose a larger photo, at least 480 by 720 pixels.");
    }
    return { ok: true, image: await toJpeg(input) };
  } catch {
    // The library throws for files that are damaged or not images at all.
    return refuse(unreadable);
  }
}

/** Results come from outside, so they are read and written anew as well. */
export const prepareResult = toJpeg;

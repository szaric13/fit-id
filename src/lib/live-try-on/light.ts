export type Light = [number, number, number];

const SQUARE = 8;
const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/**
 * The light that falls on clothes in this picture, from its average color:
 * darker in a dark room and a little warmer under a warm lamp.
 */
export function lightFrom(pixels: Uint8ClampedArray): Light {
  const sums = [0, 0, 0];
  for (let i = 0; i < pixels.length; i += 4) {
    for (let c = 0; c < 3; c += 1) sums[c] += pixels[i + c];
  }
  const [r, g, b] = sums.map((sum) => (sum * 4) / pixels.length / 255);
  const level = (r + g + b) / 3;
  const strength = clamp(0.62 + level * 0.75, 0.62, 1.05);
  const tint = (part: number) =>
    strength * clamp(1 + (part / Math.max(level, 0.05) - 1) * 0.35, 0.88, 1.12);
  return [tint(r), tint(g), tint(b)];
}

/** Reads the light a few times per second and lets it change slowly. */
export function createLightReader() {
  const canvas = document.createElement("canvas");
  canvas.width = SQUARE;
  canvas.height = SQUARE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  let light: Light = [0.95, 0.95, 0.95];
  let next = 0;
  return (picture: CanvasImageSource, now: number): Light => {
    if (!context || now < next) return light;
    const first = next === 0;
    next = now + 300;
    context.drawImage(picture, 0, 0, SQUARE, SQUARE);
    const seen = lightFrom(context.getImageData(0, 0, SQUARE, SQUARE).data);
    light = first
      ? seen
      : (light.map((old, i) => old + (seen[i] - old) * 0.3) as Light);
    return light;
  };
}

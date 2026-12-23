/** Screen colors for the color words that sources use. */
const known: Record<string, string> = {
  black: "#1d1c1c",
  graphite: "#3d3b3a",
  charcoal: "#3d3b3a",
  grey: "#8b8885",
  gray: "#8b8885",
  white: "#f1efeb",
  ivory: "#ebe3d2",
  cream: "#ebe3d2",
  sand: "#cdb795",
  beige: "#cdb795",
  camel: "#b98a55",
  brown: "#6b4a35",
  blue: "#5d7fa8",
  navy: "#27324a",
  green: "#54664f",
  red: "#8f2f2c",
};

const FALLBACK = "#a39a8f";

/** Finds a known word in names such as "Dark red". */
export function colorFor(name: string | null) {
  const words = (name ?? "").toLowerCase().split(/[^a-z]+/);
  const match = words.findLast((word) => word in known);
  return match ? known[match] : FALLBACK;
}

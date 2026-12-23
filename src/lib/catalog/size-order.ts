const letterSizes = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];

/** Letters first, from small to large, then numbers, then anything else. */
export function compareSizes(a: string, b: string) {
  const rank = (size: string) => {
    const letter = letterSizes.indexOf(size.toUpperCase());
    if (letter >= 0) return letter;
    const number = Number.parseFloat(size);
    return Number.isNaN(number) ? 10_000 : 100 + number;
  };
  return rank(a) - rank(b) || a.localeCompare(b);
}

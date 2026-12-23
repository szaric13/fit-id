export function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    trailingZeroDisplay: "stripIfInteger",
  }).format(price);
}

/** One price for a product: the lowest of its sizes and colors. */
export function priceLabel(
  variants: { price: number | null; currency: string | null }[],
) {
  const priced = variants.flatMap(({ price, currency }) =>
    price !== null && currency ? [{ price, currency }] : [],
  );
  if (priced.length === 0) return "Price not supplied";
  const lowest = priced.reduce((a, b) => (b.price < a.price ? b : a));
  const single = priced.every(({ price }) => price === lowest.price);
  return `${single ? "" : "From "}${formatPrice(lowest.price, lowest.currency)}`;
}

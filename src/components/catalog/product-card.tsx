import Link from "next/link";
import { ProductImage } from "@/components/catalog/product-image";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/catalog/format-price";
import type { ProductSummary } from "@/lib/catalog/queries";

export function ProductCard({ product }: { product: ProductSummary }) {
  const { price_from: from, price_to: to, currency } = product;

  return (
    <article className="relative">
      <ProductImage
        category={product.category}
        image={
          product.image_url
            ? { url: product.image_url, alt: product.image_alt }
            : null
        }
      />
      {product.is_demo ? (
        <Badge className="absolute top-3 left-3">Demo</Badge>
      ) : null}
      <div className="mt-4 grid gap-1">
        <p className="text-sm text-muted-foreground">{product.brand_name}</p>
        <h3 className="leading-snug font-medium">
          {/* The link covers the whole card. */}
          <Link
            href={`/app/explore/${product.id}`}
            className="outline-none after:absolute after:inset-0 hover:underline focus-visible:after:ring-3 focus-visible:after:ring-ring"
          >
            {product.name}
          </Link>
        </h3>
        <p className="text-sm">
          {from === null || !currency
            ? "Price not supplied"
            : `${from === to ? "" : "From "}${formatPrice(from, currency)}`}
        </p>
        {product.in_stock ? null : (
          <p className="text-sm text-muted-foreground">
            Not confirmed in stock
          </p>
        )}
      </div>
    </article>
  );
}

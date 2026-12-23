import Link from "next/link";
import { ProductImage } from "@/components/catalog/product-image";
import { WishlistButton } from "@/components/wardrobe/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { priceLabel } from "@/lib/catalog/format-price";
import type { WishlistItem } from "@/lib/wardrobe/queries";

/** What the visitor needs to know before opening the product again. */
function sizeText({ products: product, suggestedSize }: WishlistItem) {
  if (!product) return "No longer in the catalog";
  if (!suggestedSize) return "No size suggestion yet";
  const inStock = product.product_variants.some(
    (variant) =>
      variant.size_label === suggestedSize &&
      variant.availability === "in_stock",
  );
  return `Your size: ${suggestedSize}${inStock ? "" : ", not confirmed in stock"}`;
}

export function WishlistCard({ item }: { item: WishlistItem }) {
  const { products: product } = item;
  const photo = product?.product_images[0];

  return (
    <article className="grid gap-4">
      <div className="relative">
        <ProductImage
          category={product?.category ?? "other"}
          image={photo ? { url: photo.image_url, alt: photo.alt } : null}
        />
        {item.is_demo ? (
          <Badge className="absolute top-3 left-3">Demo</Badge>
        ) : null}
        <div className="mt-4 grid gap-1 text-sm">
          <p className="text-muted-foreground">{item.brand_name}</p>
          <h2 className="text-base leading-snug font-medium">
            {product ? (
              // The link covers the image and the text, not the buttons.
              <Link
                href={`/app/explore/${product.id}`}
                className="outline-none after:absolute after:inset-0 hover:underline focus-visible:after:ring-3 focus-visible:after:ring-ring"
              >
                {product.name}
              </Link>
            ) : (
              item.product_name
            )}
          </h2>
          {product ? <p>{priceLabel(product.product_variants)}</p> : null}
          <p>{sizeText(item)}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {product ? (
          <Button asChild variant="outline">
            <Link href={`/app/wardrobe/new?product=${product.id}`}>
              I bought it
            </Link>
          </Button>
        ) : null}
        <WishlistButton productId={item.product_id} saved />
      </div>
    </article>
  );
}

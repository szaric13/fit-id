import Link from "next/link";
import { ProductImage } from "@/components/catalog/product-image";
import { Badge } from "@/components/ui/badge";
import { fitOutcomes } from "@/lib/sizing/definitions";
import type { FitOutcome } from "@/lib/sizing/recommend";
import {
  wardrobeStatuses,
  type WardrobeStatus,
} from "@/lib/wardrobe/definitions";
import type { WardrobeItem } from "@/lib/wardrobe/queries";

/** Reads naturally for "M" and for "One size" alike. */
const sizeName = (label: string) =>
  /size/i.test(label) ? label : `Size ${label}`;

export function WardrobeCard({ item }: { item: WardrobeItem }) {
  // Null for own pieces and for products that left the catalog.
  const photo = item.products?.product_images[0];
  const status = item.status as WardrobeStatus;

  return (
    <article className="relative">
      <ProductImage
        category={item.category}
        image={photo ? { url: photo.image_url, alt: photo.alt } : null}
      />
      {item.is_demo ? (
        <Badge className="absolute top-3 left-3">Demo</Badge>
      ) : null}
      <div className="mt-4 grid gap-1 text-sm">
        {item.brand_name ? (
          <p className="text-muted-foreground">{item.brand_name}</p>
        ) : null}
        <h2 className="text-base leading-snug font-medium wrap-anywhere">
          {/* The link covers the whole card. */}
          <Link
            href={`/app/wardrobe/${item.id}`}
            className="outline-none after:absolute after:inset-0 hover:underline focus-visible:after:ring-3 focus-visible:after:ring-ring"
          >
            {item.name}
          </Link>
        </h2>
        <p className="wrap-anywhere">
          {sizeName(item.size_label)}
          {item.color ? `, ${item.color}` : ""}
        </p>
        {item.fit_feedback ? (
          <p>{fitOutcomes[item.fit_feedback as FitOutcome]}</p>
        ) : null}
        {status === "owned" ? null : (
          <p className="text-muted-foreground">{wardrobeStatuses[status]}</p>
        )}
      </div>
    </article>
  );
}

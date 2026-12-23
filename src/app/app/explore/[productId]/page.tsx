import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/catalog/product-image";
import { SizeTable } from "@/components/catalog/size-table";
import { SmartSizePanel } from "@/components/sizing/smart-size-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  availabilities,
  categories,
  cuts,
  markets,
  stretchLevels,
} from "@/lib/catalog/definitions";
import { formatPrice } from "@/lib/catalog/format-price";
import { getProduct, type Product } from "@/lib/catalog/queries";
import { formatDate } from "@/lib/format-date";
import { getSizeAdvice } from "@/lib/sizing/queries";

export const metadata: Metadata = { title: "Product" };

const labelFrom = (labels: Record<string, string>, key: string | null) =>
  key ? (labels[key] ?? key) : null;

function priceLabel(variants: Product["product_variants"]) {
  const priced = variants.flatMap(({ price, currency }) =>
    price !== null && currency ? [{ price, currency }] : [],
  );
  if (priced.length === 0) return "Price not supplied";
  const lowest = priced.reduce((a, b) => (b.price < a.price ? b : a));
  const single = priced.every(({ price }) => price === lowest.price);
  return `${single ? "" : "From "}${formatPrice(lowest.price, lowest.currency)}`;
}

export default async function ProductPage({
  params,
}: PageProps<"/app/explore/[productId]">) {
  const { productId } = await params;
  const product = await getProduct(productId);
  if (!product) notFound();
  const advice = await getSizeAdvice(product);

  const { brands: brand, product_variants: variants } = product;
  const colors = Map.groupBy(variants, ({ color }) => color ?? "");
  const images = product.product_images.map(({ image_url: url, alt }) => ({
    url,
    alt,
  }));
  const market = markets[product.market as keyof typeof markets];
  const details = [
    ["Category", labelFrom(categories, product.category)],
    ["Fit", labelFrom(cuts, product.cut)],
    ["Material", product.material],
    ["Stretch", labelFrom(stretchLevels, product.stretch)],
  ];

  return (
    <>
      <Link
        href={`/app/explore?market=${product.market}`}
        className="mb-8 w-fit py-2 text-sm underline underline-offset-4"
      >
        Back to Explore
      </Link>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="grid gap-4 self-start lg:sticky lg:top-10">
          {(images.length > 0 ? images : [null]).map((image) => (
            <ProductImage
              key={image?.url ?? "drawing"}
              category={product.category}
              image={image}
            />
          ))}
        </div>
        <div>
          {brand.is_demo ? <Badge className="mb-5">Demo product</Badge> : null}
          <p className="text-muted-foreground">{brand.name}</p>
          <h1 className="text-title mt-2">{product.name}</h1>
          <p className="mt-5 text-lg">{priceLabel(variants)}</p>
          {product.description ? (
            <p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          ) : null}
          {product.product_url ? (
            <Button asChild className="mt-8">
              <a
                href={product.product_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                View at store
              </a>
            </Button>
          ) : null}
          <SmartSizePanel product={product} advice={advice} />
          <h2 className="mt-10 text-xl font-medium">Sizes</h2>
          {[...colors].map(([color, sizes]) => (
            <div key={color} className="mt-5">
              {color ? <h3 className="mb-3 text-sm">{color}</h3> : null}
              <ul className="flex flex-wrap gap-2">
                {sizes.map(({ id, size_label: size, availability }) => (
                  <li
                    key={id}
                    className="min-w-20 border px-3 py-2 text-center"
                  >
                    <span className="block font-medium">{size}</span>
                    <span className="block text-xs text-muted-foreground">
                      {labelFrom(availabilities, availability)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <dl className="mt-10 grid gap-3 border-t pt-8 text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[7rem_1fr] gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value ?? "Not supplied"}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <section className="mt-14 border-t py-10">
        <h2 className="mb-6 text-xl font-medium">Garment measurements</h2>
        <SizeTable variants={variants} units={advice.units} />
      </section>
      <section className="border-t pt-6 text-sm leading-relaxed text-muted-foreground">
        <h2 className="sr-only">Source</h2>
        <p>
          {brand.is_demo
            ? "Demo data invented by FIT ID. This product cannot be bought."
            : `Supplied by ${brand.name}.`}{" "}
          Market: {market.label}.{" "}
          {product.source_updated_at
            ? `Updated by the source ${formatDate(product.source_updated_at)}. `
            : ""}
          Imported {formatDate(product.last_synced_at)}. Stock is not live and
          may have changed since.
        </p>
      </section>
    </>
  );
}

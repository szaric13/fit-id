import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmForm } from "@/components/forms/confirm-form";
import { PieceForm } from "@/components/wardrobe/piece-form";
import { getProduct } from "@/lib/catalog/queries";
import { deleteWardrobeItem } from "@/lib/wardrobe/actions";
import { getWardrobeItem, variantOptions } from "@/lib/wardrobe/queries";

export const metadata: Metadata = { title: "Wardrobe piece" };

export default async function PiecePage({
  params,
}: PageProps<"/app/wardrobe/[itemId]">) {
  const { itemId } = await params;
  const item = await getWardrobeItem(itemId);
  if (!item) notFound();

  // Null for own pieces, and for products that left the catalog. Both are
  // edited as plain text.
  const product = item.product_id ? await getProduct(item.product_id) : null;
  const variants = product ? variantOptions(product) : [];
  const current = variants.find(
    ({ size, color }) => size === item.size_label && color === item.color,
  );

  return (
    <>
      <Link
        href="/app/wardrobe"
        className="mb-8 w-fit py-2 text-sm underline underline-offset-4"
      >
        Back to Wardrobe
      </Link>
      <h1 className="text-title wrap-anywhere">{item.name}</h1>
      <p className="mt-3 mb-10 text-muted-foreground">
        {item.brand_name}
        {item.is_demo ? ", demo product" : ""}
        {product ? (
          <>
            {" "}
            <Link
              href={`/app/explore/${product.id}`}
              className="underline underline-offset-4"
            >
              View product
            </Link>
          </>
        ) : null}
      </p>
      <PieceForm
        itemId={item.id}
        product={
          product ? { id: product.id, variants, inWishlist: false } : undefined
        }
        saved={{
          variantId: current?.id ?? "",
          name: item.name,
          brand: item.brand_name ?? "",
          category: item.category,
          size: item.size_label,
          color: item.color ?? "",
          status: item.status,
          purchasedAt: item.purchased_at ?? "",
          fitFeedback: item.fit_feedback ?? "",
          note: item.note ?? "",
        }}
      />
      <div className="mt-12 border-t pt-8">
        <ConfirmForm
          action={deleteWardrobeItem}
          fields={{ itemId: item.id }}
          label="Remove from wardrobe"
          question="Remove this piece and its note? This cannot be undone."
          confirmLabel="Remove piece"
        />
      </div>
    </>
  );
}

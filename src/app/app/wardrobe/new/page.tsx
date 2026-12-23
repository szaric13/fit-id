import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PieceForm } from "@/components/wardrobe/piece-form";
import { getProduct } from "@/lib/catalog/queries";
import { isInWishlist, variantOptions } from "@/lib/wardrobe/queries";

export const metadata: Metadata = { title: "Add to wardrobe" };

export default async function NewPiecePage({
  searchParams,
}: PageProps<"/app/wardrobe/new">) {
  const { product: productId } = await searchParams;

  if (productId === undefined) {
    return (
      <>
        <h1 className="text-title">Add a piece</h1>
        <p className="mt-4 mb-10 max-w-xl leading-relaxed text-muted-foreground">
          Describe something you own. If you found it in{" "}
          <Link href="/app/explore" className="underline underline-offset-4">
            Explore
          </Link>
          , add it from its product page instead: how it fits then improves your
          size suggestion.
        </p>
        <PieceForm />
      </>
    );
  }

  const product = await getProduct(String(productId));
  if (!product) notFound();
  const inWishlist = await isInWishlist(product.id);

  return (
    <>
      <p className="text-muted-foreground">Add to wardrobe</p>
      <h1 className="text-title mt-2">{product.name}</h1>
      <p className="mt-3 mb-10 text-muted-foreground">
        {product.brands.name}
        {product.brands.is_demo ? ", demo product" : ""}
      </p>
      <PieceForm
        product={{
          id: product.id,
          variants: variantOptions(product),
          inWishlist,
        }}
      />
    </>
  );
}

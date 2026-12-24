import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { LiveMirror } from "@/components/live-try-on/live-mirror";
import type { Market } from "@/lib/catalog/definitions";
import { getProduct } from "@/lib/catalog/queries";
import { LIVE_MARKET } from "@/lib/live-try-on/products";
import { getLiveBody, getLiveProducts } from "@/lib/live-try-on/queries";

export const metadata: Metadata = { title: "Live mirror" };

export default async function LiveMirrorPage({
  searchParams,
}: PageProps<"/app/try-on/live">) {
  const { product: productId, speed } = await searchParams;
  const chosen = productId ? await getProduct(String(productId)) : null;
  const [products, body] = await Promise.all([
    getLiveProducts((chosen?.market as Market | undefined) ?? LIVE_MARKET),
    getLiveBody(),
  ]);

  return (
    <>
      <h1 className="text-title">Live mirror</h1>
      <p className="mt-4 mb-10 max-w-2xl leading-relaxed text-muted-foreground">
        Stand in front of your camera and see clothes move with you. Turn around
        to see the back.{" "}
        {body.chest && body.shoulder_width ? (
          "Width and length follow your measurements and those of each size."
        ) : (
          <>
            Add your chest and shoulder width in{" "}
            <Link href="/app/fit-id" className="underline underline-offset-4">
              My Fit ID
            </Link>{" "}
            to see how sizes differ on you.
          </>
        )}
      </p>
      {products.length > 0 ? (
        <LiveMirror
          products={products}
          initialProductId={chosen?.id}
          body={body}
          showsSpeed={speed !== undefined}
        />
      ) : (
        <EmptyState
          title="No products yet"
          description="The live mirror needs at least one product in the catalog."
          link={{ href: "/app/explore", label: "Open Explore" }}
        />
      )}
    </>
  );
}

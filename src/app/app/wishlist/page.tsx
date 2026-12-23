import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageLinks } from "@/components/page-links";
import { WishlistCard } from "@/components/wardrobe/wishlist-card";
import { parsePage } from "@/lib/pagination";
import { getWishlist, PAGE_SIZE } from "@/lib/wardrobe/queries";

export const metadata: Metadata = { title: "Wishlist" };

export default async function WishlistPage({
  searchParams,
}: PageProps<"/app/wishlist">) {
  const page = parsePage((await searchParams).page);
  const { items, total } = await getWishlist(page);

  return (
    <>
      <h1 className="text-title">Wishlist</h1>
      {items.length > 0 ? (
        <ul className="mt-10 grid gap-x-4 gap-y-12 sm:grid-cols-2 md:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <WishlistCard item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Nothing saved yet"
          description="Save a product in Explore to see its price and your size here."
          link={{ href: "/app/explore", label: "Open Explore" }}
        />
      )}
      <PageLinks
        page={page}
        lastPage={Math.ceil(total / PAGE_SIZE)}
        hrefFor={(target) => `/app/wishlist?page=${target}`}
      />
    </>
  );
}

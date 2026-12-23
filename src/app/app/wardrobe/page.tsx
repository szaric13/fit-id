import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageLinks } from "@/components/page-links";
import { Button } from "@/components/ui/button";
import { WardrobeCard } from "@/components/wardrobe/wardrobe-card";
import { parsePage } from "@/lib/pagination";
import {
  wardrobeStatuses,
  type WardrobeStatus,
} from "@/lib/wardrobe/definitions";
import { getWardrobe, PAGE_SIZE } from "@/lib/wardrobe/queries";

export const metadata: Metadata = { title: "Wardrobe" };

function wardrobeHref(status: WardrobeStatus | null, page = 1) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `/app/wardrobe?${query}` : "/app/wardrobe";
}

const views: { status: WardrobeStatus | null; label: string }[] = [
  { status: null, label: "All" },
  ...Object.entries(wardrobeStatuses).map(([status, label]) => ({
    status: status as WardrobeStatus,
    label,
  })),
];

export default async function WardrobePage({
  searchParams,
}: PageProps<"/app/wardrobe">) {
  const params = await searchParams;
  const page = parsePage(params.page);
  // An unknown status in the address shows everything.
  const status =
    views.find((view) => view.status === params.status)?.status ?? null;
  const { items, total } = await getWardrobe(status, page);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="text-title">Wardrobe</h1>
        <Button asChild>
          <Link href="/app/wardrobe/new">Add a piece</Link>
        </Button>
      </div>
      <nav
        aria-label="Wardrobe views"
        className="mt-10 flex flex-wrap gap-x-6 border-b"
      >
        {views.map(({ status: value, label }) => (
          <Link
            key={label}
            href={wardrobeHref(value)}
            aria-current={value === status ? "page" : undefined}
            className="border-b-2 border-transparent py-3 text-muted-foreground hover:text-foreground aria-[current]:border-foreground aria-[current]:text-foreground"
          >
            {label}
          </Link>
        ))}
      </nav>
      {items.length > 0 ? (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <WardrobeCard item={item} />
            </li>
          ))}
        </ul>
      ) : status || page > 1 ? (
        <EmptyState
          title="No pieces here"
          description="Pieces with another status are still in your wardrobe."
          link={{ href: "/app/wardrobe", label: "Show all pieces" }}
        />
      ) : (
        <EmptyState
          title="Your wardrobe is empty"
          description="Add a piece you own, or find a product you bought in Explore."
          link={{ href: "/app/explore", label: "Open Explore" }}
        />
      )}
      <PageLinks
        page={page}
        lastPage={Math.ceil(total / PAGE_SIZE)}
        hrefFor={(target) => wardrobeHref(status, target)}
      />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { FilterForm } from "@/components/catalog/filter-form";
import { ProductCard } from "@/components/catalog/product-card";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { markets } from "@/lib/catalog/definitions";
import { exploreHref, parseFilters } from "@/lib/catalog/filters";
import {
  getBrands,
  getFacets,
  PAGE_SIZE,
  searchProducts,
} from "@/lib/catalog/queries";

export const metadata: Metadata = { title: "Explore" };

export default async function ExplorePage({
  searchParams,
}: PageProps<"/app/explore">) {
  const filters = parseFilters(await searchParams);
  const { market, page } = filters;
  const [brands, facets, { products, total }] = await Promise.all([
    getBrands(),
    getFacets(market),
    searchProducts(filters),
  ]);
  const lastPage = Math.ceil(total / PAGE_SIZE);

  return (
    <>
      <h1 className="text-title">Explore</h1>
      <section className="mt-10 border-t py-10">
        <h2 className="mb-6 text-xl font-medium">Brands</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {brands.active.map(({ slug, name, is_demo: isDemo }) => (
            <li key={slug}>
              <Link
                href={`/app/explore?market=${market}&brand=${slug}`}
                className="block border p-5 transition-colors hover:bg-sand"
              >
                <span className="block font-medium">{name}</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {isDemo ? "Invented brand with demo products" : "Connected"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {brands.comingSoon.length > 0 ? (
          <p className="mt-6 max-w-2xl leading-relaxed text-muted-foreground">
            Not connected yet:{" "}
            {brands.comingSoon.map(({ name }) => name).join(", ")}. We would
            like to add them, but none of them has an agreement with FIT ID.
          </p>
        ) : null}
      </section>
      <section className="border-t py-10">
        <h2 className="mb-6 text-xl font-medium">Products</h2>
        {/* The key resets the fields when the address changes. */}
        <FilterForm
          key={exploreHref(filters)}
          filters={filters}
          brands={brands.active}
          {...facets}
        />
        {products.length > 0 ? (
          <>
            <p className="mt-10 mb-6 text-sm text-muted-foreground">
              {total} {total === 1 ? "product" : "products"} for{" "}
              {markets[market].label}
            </p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <Empty className="mt-10 border py-16">
            <EmptyHeader>
              <EmptyTitle className="text-lg">No products match</EmptyTitle>
              <EmptyDescription className="text-base">
                Remove a filter or choose another market.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild variant="outline">
                <Link href={`/app/explore?market=${market}`}>
                  Show all products
                </Link>
              </Button>
            </EmptyContent>
          </Empty>
        )}
        {lastPage > 1 ? (
          <nav
            aria-label="Pages"
            className="mt-12 flex items-center justify-center gap-6"
          >
            {page > 1 ? (
              <Button asChild variant="outline">
                <Link href={exploreHref(filters, { page: page - 1 })}>
                  Previous
                </Link>
              </Button>
            ) : null}
            <span className="text-sm">
              Page {page} of {lastPage}
            </span>
            {page < lastPage ? (
              <Button asChild variant="outline">
                <Link href={exploreHref(filters, { page: page + 1 })}>
                  Next
                </Link>
              </Button>
            ) : null}
          </nav>
        ) : null}
      </section>
    </>
  );
}

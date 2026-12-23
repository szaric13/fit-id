import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ConfirmForm } from "@/components/forms/confirm-form";
import { PageLinks } from "@/components/page-links";
import { RemoveSuggestionForm } from "@/components/sizing/remove-suggestion-form";
import { formatDate } from "@/lib/format-date";
import { parsePage } from "@/lib/pagination";
import { clearSizeHistory } from "@/lib/sizing/actions";
import { confidenceLabels } from "@/lib/sizing/definitions";
import { getSizeHistory, HISTORY_PAGE_SIZE } from "@/lib/sizing/queries";

export const metadata: Metadata = { title: "Size history" };

export default async function HistoryPage({
  searchParams,
}: PageProps<"/app/history">) {
  const page = parsePage((await searchParams).page);
  const { items, total } = await getSizeHistory(page);

  return (
    <>
      <h1 className="text-title">Size history</h1>
      {items.length > 0 ? (
        <>
          <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
            What Smart Size suggested on that day. Open a product to see the
            suggestion for your current measurements.
          </p>
          <ul className="mt-10 border-t">
            {items.map((item) => {
              const { products: product, confidence } = item;
              const name = product?.name ?? "A product that left the catalog";
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-5 border-b py-5"
                >
                  <div className="grid gap-1">
                    <p className="font-medium">
                      {product ? (
                        <Link
                          href={`/app/explore/${item.product_id}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {name}
                        </Link>
                      ) : (
                        name
                      )}
                    </p>
                    <p>
                      {item.recommended_size
                        ? `Size ${item.recommended_size}, ${confidenceLabels[
                            confidence as keyof typeof confidenceLabels
                          ].toLowerCase()} confidence`
                        : "No size fits"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {product
                        ? `${product.brands.name}${product.brands.is_demo ? " (demo)" : ""}, `
                        : ""}
                      {formatDate(item.updated_at)}
                    </p>
                  </div>
                  <RemoveSuggestionForm id={item.id} name={name} />
                </li>
              );
            })}
          </ul>
          <PageLinks
            page={page}
            lastPage={Math.ceil(total / HISTORY_PAGE_SIZE)}
            hrefFor={(target) => `/app/history?page=${target}`}
          />
          <div className="mt-10">
            <ConfirmForm
              action={clearSizeHistory}
              label="Clear history"
              question="Remove all size suggestions? Your measurements stay."
              confirmLabel="Clear history"
            />
          </div>
        </>
      ) : (
        <EmptyState
          title="No suggestions yet"
          description="Choose Find my size on a product, and the result is kept here."
          link={{ href: "/app/explore", label: "Open Explore" }}
        />
      )}
    </>
  );
}

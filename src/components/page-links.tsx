import Link from "next/link";
import { Button } from "@/components/ui/button";

type PageLinksProps = {
  page: number;
  lastPage: number;
  hrefFor: (page: number) => string;
};

export function PageLinks({ page, lastPage, hrefFor }: PageLinksProps) {
  if (lastPage <= 1) return null;

  return (
    <nav
      aria-label="Pages"
      className="mt-12 flex items-center justify-center gap-6"
    >
      {page > 1 ? (
        <Button asChild variant="outline">
          <Link href={hrefFor(page - 1)}>Previous</Link>
        </Button>
      ) : null}
      <span className="text-sm">
        Page {page} of {lastPage}
      </span>
      {page < lastPage ? (
        <Button asChild variant="outline">
          <Link href={hrefFor(page + 1)}>Next</Link>
        </Button>
      ) : null}
    </nav>
  );
}

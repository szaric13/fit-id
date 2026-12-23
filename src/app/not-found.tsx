import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="page-gutter flex min-h-svh flex-col items-start justify-center">
      <h1 className="text-title">This page does not exist.</h1>
      <p className="text-lead mt-5 text-muted-foreground">
        The link may be old, or the address mistyped.
      </p>
      <Button asChild size="lg" className="mt-9">
        <Link href="/">Go to the home page</Link>
      </Button>
    </main>
  );
}

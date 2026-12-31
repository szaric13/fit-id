"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/** Shown instead of a page. Without `retry`, the whole page is asked again. */
export function LoadProblem({ retry }: { retry?: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div role="alert">
      <h1 className="text-title">This page did not load.</h1>
      <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
        Your saved data is not affected. Try again, and if it keeps happening,
        come back in a few minutes.
      </p>
      <Button
        className="mt-8"
        pending={pending}
        onClick={() => startTransition(() => (retry ?? router.refresh)())}
      >
        {pending ? "Trying again…" : "Try again"}
      </Button>
    </div>
  );
}

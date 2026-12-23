"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <h1 className="text-title">This page did not load.</h1>
      <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
        Your saved data is not affected. Try again, and if it keeps happening,
        come back in a few minutes.
      </p>
      <Button className="mt-8" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}

"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/form-state";
import { findMySize } from "@/lib/sizing/actions";

export function FindSizeForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(findMySize, initialFormState);

  return (
    <form action={action} className="grid justify-items-start gap-3">
      <input type="hidden" name="productId" value={productId} />
      <Button type="submit" disabled={pending}>
        {pending ? "Comparing…" : "Find my size"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

"use client";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { passFocusOn } from "@/lib/focus";
import { initialFormState } from "@/lib/form-state";
import { findMySize } from "@/lib/sizing/actions";
import { useFormAction } from "@/lib/use-form-action";

export function FindSizeForm({ productId }: { productId: string }) {
  const [state, action, pending] = useFormAction(findMySize, initialFormState);

  return (
    <form
      ref={passFocusOn}
      action={action}
      className="grid justify-items-start gap-3"
    >
      <input type="hidden" name="productId" value={productId} />
      <Button type="submit" pending={pending}>
        {pending ? "Comparing…" : "Find my size"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

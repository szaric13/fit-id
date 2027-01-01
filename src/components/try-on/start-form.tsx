"use client";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/form-state";
import { startTryOn } from "@/lib/try-on/actions";
import { useFormAction } from "@/lib/use-form-action";

type StartFormProps = { productId: string; label: string; disabled?: boolean };

export function StartForm({ productId, label, disabled }: StartFormProps) {
  const [state, action, pending] = useFormAction(startTryOn, initialFormState);

  return (
    <form action={action} className="grid justify-items-start gap-3">
      <input type="hidden" name="productId" value={productId} />
      <Button type="submit" pending={pending} disabled={disabled}>
        {pending ? "Starting…" : label}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

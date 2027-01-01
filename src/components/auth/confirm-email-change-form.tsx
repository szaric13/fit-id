"use client";

import Link from "next/link";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { confirmEmailChange } from "@/lib/account/actions";
import { initialFormState } from "@/lib/form-state";
import { useFormAction } from "@/lib/use-form-action";

export function ConfirmEmailChangeForm({ tokenHash }: { tokenHash: string }) {
  const [state, action, pending] = useFormAction(
    confirmEmailChange,
    initialFormState,
  );

  return (
    <form action={action} className="grid justify-items-start gap-6">
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <FormMessage state={state} />
      {state.status === "success" ? (
        <Button asChild variant="outline">
          <Link href="/app/settings">Open settings</Link>
        </Button>
      ) : (
        <Button type="submit" size="lg" pending={pending}>
          {pending ? "Confirming…" : "Confirm change"}
        </Button>
      )}
    </form>
  );
}

"use client";

import { useActionState } from "react";
import Link from "next/link";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { confirmEmailChange } from "@/lib/account/actions";
import { initialFormState } from "@/lib/form-state";

export function ConfirmEmailChangeForm({ tokenHash }: { tokenHash: string }) {
  const [state, action, pending] = useActionState(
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
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Confirming…" : "Confirm change"}
        </Button>
      )}
    </form>
  );
}

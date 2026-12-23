"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { confirmEmail } from "@/lib/auth/actions";
import { initialFormState } from "@/lib/auth/form-state";

export function ConfirmEmailForm({ tokenHash }: { tokenHash: string }) {
  const [state, action, pending] = useActionState(
    confirmEmail,
    initialFormState,
  );

  return (
    <form action={action} className="grid justify-items-start gap-6">
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Confirming…" : "Confirm email"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

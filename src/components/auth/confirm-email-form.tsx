"use client";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { confirmEmail } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";
import { useFormAction } from "@/lib/use-form-action";

export function ConfirmEmailForm({ tokenHash }: { tokenHash: string }) {
  const [state, action, pending] = useFormAction(
    confirmEmail,
    initialAuthState,
  );

  return (
    <form action={action} className="grid justify-items-start gap-6">
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <Button type="submit" size="lg" pending={pending}>
        {pending ? "Confirming…" : "Confirm email"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { resendConfirmation } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";

export function ResendConfirmation({ email }: { email: string }) {
  const [state, action, pending] = useActionState(
    resendConfirmation,
    initialAuthState,
  );

  return (
    <form action={action} className="grid justify-items-start gap-4">
      <input type="hidden" name="email" value={email} />
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Sending…" : "Send a new link"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

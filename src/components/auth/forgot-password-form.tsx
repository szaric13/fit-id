"use client";

import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { requestPasswordReset } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";
import { useFormAction } from "@/lib/use-form-action";

export function ForgotPasswordForm() {
  const [state, action, pending] = useFormAction(
    requestPasswordReset,
    initialAuthState,
  );

  if (state.status === "success") {
    return (
      <div role="status">
        <h2 className="text-xl font-medium">Check your inbox</h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          If {state.email} belongs to an account, a link to set a new password
          is on its way. It works for one hour.
        </p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="grid gap-6">
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.email}
        errors={state.fieldErrors?.email}
      />
      <Button type="submit" size="lg" pending={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

"use client";

import { PasswordField } from "@/components/auth/password-field";
import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { changeEmail } from "@/lib/account/actions";
import { initialFormState } from "@/lib/form-state";
import { useFormAction } from "@/lib/use-form-action";

export function ChangeEmailForm() {
  const [state, action, pending] = useFormAction(
    changeEmail,
    initialFormState,
  );

  return (
    <form action={action} noValidate className="grid max-w-md gap-6">
      <FormField
        name="email"
        label="New email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <PasswordField
        id="email-current-password"
        name="currentPassword"
        label="Your password"
        autoComplete="current-password"
        required
        errors={state.fieldErrors?.currentPassword}
      />
      <Button type="submit" pending={pending} className="justify-self-start">
        {pending ? "Sending…" : "Change email"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

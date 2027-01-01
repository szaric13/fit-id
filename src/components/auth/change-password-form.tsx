"use client";

import { FormMessage } from "@/components/forms/form-message";
import { PasswordField } from "@/components/auth/password-field";
import { Button } from "@/components/ui/button";
import { changePassword } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/validation";
import { useFormAction } from "@/lib/use-form-action";

export function ChangePasswordForm() {
  const [state, action, pending] = useFormAction(
    changePassword,
    initialAuthState,
  );

  return (
    <form action={action} noValidate className="grid max-w-md gap-6">
      <PasswordField
        name="currentPassword"
        label="Current password"
        autoComplete="current-password"
        required
        errors={state.fieldErrors?.currentPassword}
      />
      <PasswordField
        name="password"
        label="New password"
        autoComplete="new-password"
        required
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        errors={state.fieldErrors?.password}
      />
      <PasswordField
        name="confirmPassword"
        label="Repeat new password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <Button type="submit" pending={pending} className="justify-self-start">
        {pending ? "Saving…" : "Change password"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

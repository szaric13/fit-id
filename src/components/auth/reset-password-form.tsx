"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { PasswordField } from "@/components/auth/password-field";
import type { EmailLink } from "@/components/auth/email-link";
import { Button } from "@/components/ui/button";
import { resetPassword } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/validation";

type ResetPasswordFormProps = {
  link: Extract<EmailLink, { kind: "token" | "code" }>;
};

export function ResetPasswordForm({ link }: ResetPasswordFormProps) {
  const [state, action, pending] = useActionState(
    resetPassword,
    initialAuthState,
  );

  return (
    <form action={action} noValidate className="grid gap-6">
      {link.kind === "token" ? (
        <input type="hidden" name="tokenHash" value={link.tokenHash} />
      ) : (
        <input type="hidden" name="code" value={link.code} />
      )}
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
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

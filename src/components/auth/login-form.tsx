"use client";

import Link from "next/link";
import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { PasswordField } from "@/components/auth/password-field";
import { ResendConfirmation } from "@/components/auth/resend-confirmation";
import { Button } from "@/components/ui/button";
import { logIn } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";
import { useFormAction } from "@/lib/use-form-action";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useFormAction(logIn, initialAuthState);

  return (
    <div className="grid gap-6">
      <form action={action} noValidate className="grid gap-6">
        <input type="hidden" name="next" value={next} />
        <FormField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          errors={state.fieldErrors?.email}
        />
        <PasswordField
          name="password"
          label="Password"
          autoComplete="current-password"
          required
          errors={state.fieldErrors?.password}
        />
        <Link
          href="/forgot-password"
          className="w-fit text-sm underline underline-offset-4"
        >
          Forgot password?
        </Link>
        <Button type="submit" size="lg" pending={pending}>
          {pending ? "Logging in…" : "Log in"}
        </Button>
        <FormMessage state={state} />
      </form>
      {state.needsConfirmation && state.email ? (
        <ResendConfirmation email={state.email} />
      ) : null}
    </div>
  );
}

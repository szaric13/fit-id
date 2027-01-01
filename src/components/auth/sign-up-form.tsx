"use client";

import Link from "next/link";
import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { PasswordField } from "@/components/auth/password-field";
import { ResendConfirmation } from "@/components/auth/resend-confirmation";
import { Button } from "@/components/ui/button";
import { signUp } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/validation";
import { useFormAction } from "@/lib/use-form-action";

const checkboxClass = "mt-0.5 size-5 shrink-0 accent-primary";

export function SignUpForm() {
  const [state, action, pending] = useFormAction(signUp, initialAuthState);

  if (state.status === "success" && state.email) {
    return (
      <div className="grid gap-6">
        <div role="status">
          <h2 className="text-xl font-medium">Check your inbox</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            If {state.email} can be used for a new account, a confirmation link
            is on its way. It works for one hour.
          </p>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            Already have an account with this email? Then no email will come.{" "}
            <Link
              href="/login"
              className="text-foreground underline underline-offset-4"
            >
              Log in
            </Link>{" "}
            or{" "}
            <Link
              href="/forgot-password"
              className="text-foreground underline underline-offset-4"
            >
              set a new password
            </Link>
            .
          </p>
        </div>
        <ResendConfirmation email={state.email} />
      </div>
    );
  }

  const legalError = state.fieldErrors?.acceptLegal?.[0];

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
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        required
        hint={`At least ${PASSWORD_MIN_LENGTH} characters. A few unrelated words work well.`}
        errors={state.fieldErrors?.password}
      />
      <PasswordField
        name="confirmPassword"
        label="Repeat password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <div className="grid gap-4 text-sm leading-relaxed">
        <div>
          <label className="flex gap-3">
            <input
              type="checkbox"
              name="acceptLegal"
              required
              aria-invalid={legalError ? true : undefined}
              aria-describedby={legalError ? "acceptLegal-error" : undefined}
              className={checkboxClass}
            />
            <span>
              I accept the{" "}
              <Link href="/terms" className="underline underline-offset-4">
                Terms
              </Link>{" "}
              and have read the{" "}
              <Link href="/privacy" className="underline underline-offset-4">
                Privacy policy
              </Link>
              .
            </span>
          </label>
          {legalError ? (
            <p id="acceptLegal-error" className="mt-2 text-destructive">
              {legalError}
            </p>
          ) : null}
        </div>
        <label className="flex gap-3">
          <input type="checkbox" name="marketing" className={checkboxClass} />
          <span>Send me occasional news about FIT ID. Optional.</span>
        </label>
      </div>
      <Button type="submit" size="lg" pending={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

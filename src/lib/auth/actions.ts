"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { LEGAL_VERSION } from "@/config/legal";
import { absoluteUrl } from "@/config/site";
import { takeAttempt, TOO_MANY_ATTEMPTS } from "@/lib/auth/attempt-limits";
import type { AuthFormState } from "@/lib/auth/form-state";
import { safeRedirectPath } from "@/lib/auth/redirect-path";
import { requireUser } from "@/lib/auth/user";
import {
  changePasswordSchema,
  emailSchema,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
  tokenSchema,
} from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

type AuthFailure = { code?: string; status?: number };

const LINK_EXPIRED =
  "This link has expired or was already used. Request a new one.";

const OTHER_BROWSER =
  "Open this link in the browser where you asked for it, or request a new one here.";
const expiredLinkCodes = [
  "otp_expired",
  "flow_state_not_found",
  "flow_state_expired",
];
const isOtherBrowser = ({ name, code }: AuthFailure & { name?: string }) =>
  name === "AuthPKCECodeVerifierMissingError" ||
  code === "bad_code_verifier" ||
  code === "pkce_code_verifier_not_found";

function invalid(error: z.ZodError, formData: FormData): AuthFormState {
  const email = formData.get("email");
  return {
    status: "error",
    fieldErrors: z.flattenError(error).fieldErrors,
    email: typeof email === "string" ? email : undefined,
  };
}

const tooMany = (email?: string): AuthFormState => ({
  status: "error",
  email,
  message: TOO_MANY_ATTEMPTS,
});

/** Logs the error code only, never emails, passwords or tokens. */
function failure(
  action: string,
  error: AuthFailure,
  email?: string,
): AuthFormState {
  console.error(`[auth] ${action} failed`, {
    code: error.code,
    status: error.status,
  });
  const isRateLimited = error.status === 429 || error.code?.startsWith("over_");
  return {
    status: "error",
    email,
    message: isRateLimited
      ? "Too many attempts. Wait a few minutes and try again."
      : "Something went wrong on our side. Try again in a moment.",
  };
}

export async function signUp(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { email, password, marketing } = parsed.data;
  if (!(await takeAttempt("signUp", email))) return tooMany(email);
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: absoluteUrl("/login"),
      data: {
        legal_version: LEGAL_VERSION,
        marketing_consent: marketing === "on",
      },
    },
  });

  if (error?.code === "weak_password") {
    return {
      status: "error",
      email,
      fieldErrors: { password: ["Choose a stronger password."] },
    };
  }
  // An existing address gets the same answer, so accounts cannot be probed.
  if (error && error.code !== "user_already_exists") {
    return failure("sign-up", error, email);
  }
  return { status: "success", email };
}

export async function resendConfirmation(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { email } = parsed.data;
  if (!(await takeAttempt("email", email))) return tooMany(email);
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: absoluteUrl("/login") },
  });
  if (error) return failure("resend", error, email);
  return {
    status: "success",
    email,
    message:
      "If this email still has to be confirmed, a new link is on its way.",
  };
}

export async function confirmEmail(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = tokenSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: LINK_EXPIRED };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    type: "email",
    token_hash: parsed.data.tokenHash,
  });
  if (error?.code === "otp_expired") {
    return { status: "error", message: LINK_EXPIRED };
  }
  if (error) return failure("confirm-email", error);
  redirect("/app/fit-id");
}

export async function logIn(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { email, password } = parsed.data;
  const takeBack = await takeAttempt("login", email);
  if (!takeBack) return tooMany(email);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error?.code === "invalid_credentials") {
    return {
      status: "error",
      email,
      message: "The email or password is incorrect.",
    };
  }
  // Supabase returns this only after the password was correct.
  if (error?.code === "email_not_confirmed") {
    return {
      status: "error",
      email,
      needsConfirmation: true,
      message: "Confirm your email before you log in.",
    };
  }
  if (error) return failure("login", error, email);
  takeBack();
  redirect(safeRedirectPath(formData.get("next")));
}

export async function requestPasswordReset(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { email } = parsed.data;
  if (!(await takeAttempt("email", email))) return tooMany(email);
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: absoluteUrl("/reset-password"),
  });
  if (error) return failure("password-reset-request", error, email);
  return { status: "success", email };
}

export async function resetPassword(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return fieldErrors.tokenHash || fieldErrors.code
      ? { status: "error", message: LINK_EXPIRED }
      : { status: "error", fieldErrors };
  }

  const { tokenHash, code, password } = parsed.data;
  if (!tokenHash && !code) return { status: "error", message: LINK_EXPIRED };
  const supabase = await createClient();
  const { error: linkError } = tokenHash
    ? await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash })
    : await supabase.auth.exchangeCodeForSession(code!);
  if (linkError && expiredLinkCodes.includes(linkError.code ?? "")) {
    return { status: "error", message: LINK_EXPIRED };
  }
  // The code only works together with a cookie from the first request.
  if (linkError && isOtherBrowser(linkError)) {
    return { status: "error", message: OTHER_BROWSER };
  }
  if (linkError) return failure("password-reset-link", linkError);

  const { error } = await supabase.auth.updateUser({ password });
  // Choosing the password they already have still leaves the account usable.
  if (error && error.code !== "same_password") {
    // The link is spent, so do not leave a half-finished session behind.
    await supabase.auth.signOut({ scope: "local" });
    return failure("password-reset", error);
  }

  await supabase.auth.signOut({ scope: "others" });
  redirect("/app");
}

export async function changePassword(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { currentPassword, password } = parsed.data;
  const takeBack = await takeAttempt("password", user.id);
  if (!takeBack) return tooMany();
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password,
    current_password: currentPassword,
  });

  if (error?.code === "same_password") {
    return {
      status: "error",
      fieldErrors: { password: ["Choose a password you are not using now."] },
    };
  }
  if (error?.code?.startsWith("current_password")) {
    return {
      status: "error",
      fieldErrors: { currentPassword: ["This is not your current password."] },
    };
  }
  if (error) return failure("change-password", error);
  takeBack();

  await supabase.auth.signOut({ scope: "others" });
  return {
    status: "success",
    message: "Password changed. Other devices have been logged out.",
  };
}

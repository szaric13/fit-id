"use server";

import { revalidatePath } from "next/cache";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { z } from "zod";
import { LEGAL_VERSION } from "@/config/legal";
import { absoluteUrl } from "@/config/site";
import { takeAttempt, TOO_MANY_ATTEMPTS } from "@/lib/auth/attempt-limits";
import { requireUser, type CurrentUser } from "@/lib/auth/user";
import {
  changeEmailSchema,
  deleteAccountSchema,
  tokenSchema,
} from "@/lib/auth/validation";
import type { FormState } from "@/lib/form-state";
import { supabaseConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { deleteTryOnFiles } from "@/lib/try-on/files";

const failed = (message: string): FormState => ({ status: "error", message });
const NOT_SAVED = "Your change was not saved. Try again in a moment.";
const LINK_EXPIRED =
  "This link has expired or was already used. Change your email again.";

function log(action: string, error: { code?: string; name?: string }) {
  console.error(`[account] ${action} failed`, {
    code: error.code ?? error.name,
  });
}

const wrongPassword: FormState = {
  status: "error",
  fieldErrors: { currentPassword: ["This is not your current password."] },
};

/**
 * Logs in once more, apart from the visitor's own session. The result is a
 * client that proves the password was entered just now.
 */
async function withPassword(user: CurrentUser, password: string) {
  const takeBack = await takeAttempt("password", user.id);
  if (!takeBack) return { problem: failed(TOO_MANY_ATTEMPTS) };
  if (!supabaseConfig) return { problem: failed(NOT_SAVED) };

  const client = createPlainClient<Database>(
    supabaseConfig.url,
    supabaseConfig.anonKey,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await client.auth.signInWithPassword({
    email: user.email,
    password,
  });
  if (error?.code === "invalid_credentials") return { problem: wrongPassword };
  if (error) {
    log("password check", error);
    return { problem: failed(NOT_SAVED) };
  }
  takeBack();
  return { client };
}

export async function changeEmail(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = changeEmailSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return { status: "error", fieldErrors, values };
  }
  const { email, currentPassword } = parsed.data;
  if (email.toLowerCase() === user.email.toLowerCase()) {
    return {
      status: "error",
      fieldErrors: { email: ["This is already your email."] },
      values,
    };
  }

  const { problem, client } = await withPassword(user, currentPassword);
  if (problem) return { ...problem, values };
  const { error } = await client.auth.updateUser(
    { email },
    { emailRedirectTo: absoluteUrl("/app/settings") },
  );
  await client.auth.signOut({ scope: "local" });
  // An address with an account gets the same answer, so nobody can probe it.
  if (error && error.code !== "email_exists") {
    log("change email", error);
    return { ...failed(NOT_SAVED), values };
  }
  return {
    status: "success",
    message:
      "We sent a link to both addresses. Your email changes after you open both.",
  };
}

export async function confirmEmailChange(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = tokenSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return failed(LINK_EXPIRED);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    type: "email_change",
    token_hash: parsed.data.tokenHash,
  });
  if (error?.code === "otp_expired") return failed(LINK_EXPIRED);
  if (error) {
    log("confirm email change", error);
    return failed(NOT_SAVED);
  }
  revalidatePath("/app", "layout");
  // The first of the two links confirms its address but gives no session.
  return {
    status: "success",
    message: data.session
      ? "Your email is changed."
      : "This address is confirmed. Now open the link that we sent to the other one.",
  };
}

export async function setMarketingConsent(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const granted = formData.get("granted") === "1";
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_marketing_consent", {
    p_granted: granted,
    p_version: LEGAL_VERSION,
  });
  if (error) {
    log("marketing consent", error);
    return failed(NOT_SAVED);
  }
  revalidatePath("/app/settings");
  return {
    status: "success",
    message: granted
      ? "You will receive news from FIT ID."
      : "You will not receive news from FIT ID.",
  };
}

export async function deleteAccount(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = deleteAccountSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  const { problem, client } = await withPassword(
    user,
    parsed.data.currentPassword,
  );
  if (problem) return problem;

  // Files first: the database refuses to delete an account that still has any.
  const fileError = await deleteTryOnFiles(client, user.id);
  const { error } = fileError
    ? { error: fileError }
    : await client.rpc("delete_own_account");
  if (error) {
    log("delete account", error);
    return failed("Your account was not deleted. Try again in a moment.");
  }

  // The form now posts to /auth/logout, which clears this browser.
  return { status: "success" };
}

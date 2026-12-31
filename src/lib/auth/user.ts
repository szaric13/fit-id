import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import {
  AuthUnavailableError,
  isAuthUnavailable,
} from "@/lib/auth/unavailable";
import { supabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; email: string };

/**
 * Asks the auth server rather than trusting the token alone, so a session that
 * was ended on another device stops working immediately. Throws when there is
 * no answer: the visitor may well be signed in.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!supabaseConfig) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (isAuthUnavailable(error)) {
    console.error("[auth] check session failed", { status: error?.status });
    throw new AuthUnavailableError();
  }
  return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
});

/** Call this in every private page, action and query. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

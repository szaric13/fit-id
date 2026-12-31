import { isAuthRetryableFetchError } from "@supabase/supabase-js";

/** The auth server gave no verdict, so nobody knows who the visitor is. */
export class AuthUnavailableError extends Error {
  name = "AuthUnavailableError";
}

/**
 * True when the auth server did not answer, failed itself or was too busy.
 * That says nothing about the session, so it must not count as signed out.
 */
export const isAuthUnavailable = (error: unknown) =>
  isAuthRetryableFetchError(error) ||
  (error as { status?: number } | null)?.status === 429;

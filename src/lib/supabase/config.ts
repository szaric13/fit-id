import type { CookieOptionsWithName } from "@supabase/ssr";

// These must be written out in full: Next.js replaces them at build time.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Null when this environment has no Supabase project, so pages can say so. */
export const supabaseConfig = url && anonKey ? { url, anonKey } : null;

/** The browser never needs the session, so scripts cannot read the cookie. */
export const sessionCookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

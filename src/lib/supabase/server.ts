import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "@/lib/supabase/database.types";
import { sessionCookieOptions, supabaseConfig } from "@/lib/supabase/config";
import { timeLimitedFetch } from "@/lib/supabase/time-limit";

export async function createClient() {
  if (!supabaseConfig) {
    throw new Error("Supabase environment variables are missing.");
  }
  const cookieStore = await cookies();
  // Checking session expiry reads the clock, so never prerender past here.
  await io();

  return createServerClient<Database>(
    supabaseConfig.url,
    supabaseConfig.anonKey,
    {
      cookieOptions: sessionCookieOptions,
      global: { fetch: timeLimitedFetch },
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot write cookies. The proxy has already
            // refreshed the session for this request, so nothing is lost.
          }
        },
      },
    },
  );
}

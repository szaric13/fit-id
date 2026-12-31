import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthUnavailable } from "@/lib/auth/unavailable";
import { sessionCookieOptions, supabaseConfig } from "@/lib/supabase/config";
import { timeLimitedFetch } from "@/lib/supabase/time-limit";

/**
 * Refreshes the session and turns signed-out visitors away early.
 * This is a quick check only: `requireUser` makes the binding decision.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let isSignedIn = false;

  if (supabaseConfig) {
    const supabase = createServerClient(
      supabaseConfig.url,
      supabaseConfig.anonKey,
      {
        cookieOptions: sessionCookieOptions,
        global: { fetch: timeLimitedFetch },
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (cookiesToSet, headers) => {
            for (const { name, value } of cookiesToSet) {
              request.cookies.set(name, value);
            }
            response = NextResponse.next({ request });
            for (const { name, value, options } of cookiesToSet) {
              response.cookies.set(name, value, options);
            }
            for (const [name, value] of Object.entries(headers ?? {})) {
              response.headers.set(name, value);
            }
          },
        },
      },
    );
    const { data, error } = await supabase.auth.getClaims();
    // Without an answer, the page decides. It shows an error and no data.
    isSignedIn = Boolean(data?.claims) || isAuthUnavailable(error);
  }

  if (!isSignedIn) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    const redirect = NextResponse.redirect(loginUrl);
    // Keep cookie changes, such as clearing an expired session.
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    return redirect;
  }

  return response;
}

export const config = { matcher: ["/app", "/app/:path*"] };

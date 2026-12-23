import { cookies } from "next/headers";
import { supabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * A plain form post instead of a Server Action: it forces a full page load.
 * Client-side navigation would keep the last private page hidden in memory.
 */
export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return new Response(null, { status: 403 });
  }

  const formData = await request.formData();
  const everywhere = formData.get("scope") === "global";
  // After an account was deleted there is no session left to end.
  const deleted = formData.get("scope") === "deleted";

  if (supabaseConfig) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({
      scope: everywhere ? "global" : "local",
    });
    if (error) {
      console.error("[auth] logout failed", {
        code: error.code,
        status: error.status,
      });
      // Log this browser out even when the auth server cannot be reached.
      const cookieStore = await cookies();
      for (const { name } of cookieStore.getAll()) {
        if (name.startsWith("sb-")) cookieStore.delete(name);
      }
    }
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: deleted ? "/account-deleted" : everywhere ? "/login" : "/",
      "Clear-Site-Data": '"cache"',
      "Cache-Control": "no-store",
    },
  });
}

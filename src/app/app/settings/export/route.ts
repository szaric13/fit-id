import { getCurrentUser } from "@/lib/auth/user";
import { collectUserData } from "@/lib/account/queries";

/** Downloads everything that FIT ID stores about the visitor. */
export async function GET(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return new Response(null, { status: 403 });
  }
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });

  return new Response(JSON.stringify(await collectUserData(), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fit-id-data.json"',
      "Cache-Control": "no-store",
    },
  });
}

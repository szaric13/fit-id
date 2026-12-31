import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { isAuthUnavailable } from "../src/lib/auth/unavailable";

/** Asks a made-up auth server who the visitor is, and returns the error. */
async function errorFrom(answer: () => Response) {
  const supabase = createClient("http://auth.test", "key", {
    auth: { persistSession: false },
    global: { fetch: async () => answer() },
  });
  return (await supabase.auth.getUser("token")).error;
}
const json = (status: number, body: object) => () =>
  new Response(JSON.stringify(body), { status });

test("a silent or failing auth server does not mean signed out", async () => {
  const noConnection = () => {
    throw new TypeError("fetch failed");
  };
  expect(isAuthUnavailable(await errorFrom(noConnection))).toBe(true);
  for (const answer of [
    json(503, { message: "name resolution failed" }),
    json(500, { message: "Internal error" }),
    json(429, { code: "over_request_rate_limit" }),
    () => new Response("<html>Bad gateway</html>", { status: 502 }),
  ]) {
    expect(isAuthUnavailable(await errorFrom(answer))).toBe(true);
  }
});

test("a refused session means signed out", async () => {
  for (const answer of [
    json(401, { code: "bad_jwt" }),
    json(403, { code: "session_not_found" }),
    json(403, { code: "user_not_found" }),
  ]) {
    const error = await errorFrom(answer);
    expect(error).not.toBeNull();
    expect(isAuthUnavailable(error)).toBe(false);
  }
  expect(isAuthUnavailable(null)).toBe(false);
});

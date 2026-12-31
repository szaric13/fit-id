import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { isAuthUnavailable } from "../src/lib/auth/unavailable";
import { createTimeLimitedFetch } from "../src/lib/supabase/time-limit";

/** A server that takes every request and answers only the ones for storage. */
async function withSilentServer(
  run: (url: string, requests: string[]) => Promise<void>,
) {
  const requests: string[] = [];
  const server = createServer((request, response) => {
    requests.push(`${request.method} ${request.url}`);
    if (request.url?.startsWith("/storage/")) {
      setTimeout(() => response.end("late"), 300);
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address() as AddressInfo;
    await run(`http://127.0.0.1:${port}`, requests);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test("a silent Supabase is reported once, not waited for", async () => {
  await withSilentServer(async (url, requests) => {
    const supabase = createClient(url, "key", {
      auth: { persistSession: false },
      global: { fetch: createTimeLimitedFetch({ read: 100, write: 200 }) },
    });
    const { data, error } = await supabase.from("products").select("id");
    expect(data).toBeNull();
    expect(error).not.toBeNull();
    // Reading is repeated after other failures, but not after a long wait.
    expect(requests).toHaveLength(1);

    const saved = await supabase.from("products").insert({ id: 1 });
    expect(saved.error).not.toBeNull();

    const user = await supabase.auth.getUser("token");
    expect(isAuthUnavailable(user.error)).toBe(true);
  });
});

test("photos have no time limit", async () => {
  await withSilentServer(async (url) => {
    const limited = createTimeLimitedFetch({ read: 50, write: 50 });
    const response = await limited(`${url}/storage/v1/object/photo.jpg`);
    expect(await response.text()).toBe("late");
  });
});

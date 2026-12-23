import type { Page } from "@playwright/test";
import sharp from "sharp";
import { rest, supabaseKey, supabaseUrl } from "./accounts";
import { testImageUrl } from "./catalog";

export const photo = () =>
  sharp({
    create: { width: 900, height: 1350, channels: 3, background: "#b9a48c" },
  })
    .jpeg()
    .toBuffer();

/** Calls the file storage directly, past every check in the app. */
export async function storage(
  token: string | null,
  method: string,
  path: string,
  body?: Buffer | object,
) {
  const isFile = Buffer.isBuffer(body);
  const response = await fetch(`${supabaseUrl}/storage/v1/object/${path}`, {
    method,
    headers: {
      apikey: supabaseKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      // An empty body with a content type is refused before any rule is checked.
      ...(body
        ? { "Content-Type": isFile ? "image/jpeg" : "application/json" }
        : {}),
    },
    body: isFile ? new Uint8Array(body) : body && JSON.stringify(body),
  });
  return { ok: response.ok, status: response.status };
}

export async function prepareForTryOn(user: { token: string; id: string }) {
  await rest(user.token, "rpc/grant_try_on_consent", "POST", {
    p_version: "test",
  });
  return storage(
    user.token,
    "POST",
    `try-on/${user.id}/photo.jpg`,
    await photo(),
  );
}

export const start = (token: string, product: string) =>
  rest(token, "rpc/start_try_on", "POST", {
    p_product_id: product,
    p_provider: "demo",
  });

/** Answers requests for the image of a test product. */
export const serveTestImage = (page: Page) =>
  page.route(testImageUrl, async (route) =>
    route.fulfill({ contentType: "image/jpeg", body: await photo() }),
  );

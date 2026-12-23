import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import { rowRange } from "@/lib/pagination";
import { createClient } from "@/lib/supabase/server";
import { TRY_ON_TERMS_VERSION, tryOnImage } from "@/lib/try-on/definitions";
import type { TryOnProvider } from "@/lib/try-on/provider";

export const BUCKET = "try-on";
export const SESSIONS_PAGE_SIZE = 12;
const LINK_SECONDS = 600;

export const photoPath = (userId: string) => `${userId}/photo.jpg`;
export const resultPath = (userId: string, sessionId: string) =>
  `${userId}/results/${sessionId}.jpg`;

/** File names contain user ids, so only the short error name is logged. */
export function tryOnError(
  action: string,
  error: { code?: string; name?: string },
) {
  console.error(`[try-on] ${action} failed`, {
    code: error.code ?? error.name,
  });
  return new Error(`Could not complete: ${action}`);
}

/** Naming the provider means that a new one needs a new agreement. */
export const consentVersion = (provider: TryOnProvider) =>
  `${TRY_ON_TERMS_VERSION}:${provider.id}`;

export async function hasTryOnConsent(provider: TryOnProvider) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_consents")
    .select("id")
    .eq("user_id", user.id)
    .eq("consent_type", "try_on")
    .eq("version", consentVersion(provider))
    .is("withdrawn_at", null)
    .maybeSingle();
  if (error) throw tryOnError("load consent", error);
  return data !== null;
}

/** A link to the visitor's photo that works for ten minutes, or null. */
export async function getPhotoLink() {
  const user = await requireUser();
  const files = (await createClient()).storage.from(BUCKET);
  const { data, error } = await files.list(user.id, { search: "photo.jpg" });
  if (error) throw tryOnError("find photo", error);
  if (data.length === 0) return null;
  const link = await files.createSignedUrl(photoPath(user.id), LINK_SECONDS);
  if (link.error) throw tryOnError("open photo", link.error);
  return link.data.signedUrl;
}

/** Products whose source allows their image to be processed. */
export async function getTryOnProducts() {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      `id, name, category, market, brands (name, is_demo),
       product_images!inner (image_url, alt, allows_try_on)`,
    )
    .eq("product_images.allows_try_on", true)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(24);
  if (error) throw tryOnError("load products", error);
  return data.filter((product) => tryOnImage(product));
}

const sessionColumns =
  "id, product_id, product_name, brand_name, is_demo, status, provider, error_code, kept, created_at";

export async function getSessions(page: number) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("try_on_sessions")
    .select(sessionColumns, { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .order("id")
    .range(...rowRange(page, SESSIONS_PAGE_SIZE));
  // PGRST103: the page is past the end, for example after deleting pictures.
  if (error && error.code !== "PGRST103") {
    throw tryOnError("load pictures", error);
  }

  const finished = (data ?? []).filter(({ status }) => status === "succeeded");
  const links = new Map<string, string>();
  if (finished.length > 0) {
    const { data: signed, error: linkError } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(
        finished.map(({ id }) => resultPath(user.id, id)),
        LINK_SECONDS,
      );
    if (linkError) throw tryOnError("open pictures", linkError);
    finished.forEach(({ id }, index) => {
      const url = signed[index]?.signedUrl;
      if (url) links.set(id, url);
    });
  }
  return {
    sessions: (data ?? []).map((session) => ({
      ...session,
      // Missing when the file was already cleaned up.
      picture: links.get(session.id) ?? null,
    })),
    total: count ?? 0,
  };
}

export type TryOnSession = Awaited<
  ReturnType<typeof getSessions>
>["sessions"][number];

/** Returns null when the picture does not exist or belongs to someone else. */
export async function getSession(id: string) {
  const user = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("try_on_sessions")
    .select(sessionColumns)
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw tryOnError("load picture", error);
  if (!data) return null;
  if (data.status !== "succeeded") return { ...data, picture: null };
  const link = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(resultPath(user.id, id), LINK_SECONDS);
  return { ...data, picture: link.data?.signedUrl ?? null };
}

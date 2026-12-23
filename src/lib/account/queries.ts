import "server-only";
import { requireUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import { BUCKET, photoPath, resultPath } from "@/lib/try-on/files";

export async function hasMarketingConsent() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_consents")
    .select("id")
    .eq("user_id", user.id)
    .eq("consent_type", "marketing")
    .is("withdrawn_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not load the marketing consent");
  return data !== null;
}

/** Every table with the visitor's data, and the column that sorts it. */
const tables = {
  profiles: "user_id",
  body_profiles: "user_id",
  body_measurements: "id",
  user_consents: "id",
  wardrobe_items: "id",
  wishlist_items: "id",
  fit_recommendations: "id",
  fit_feedback: "id",
  try_on_sessions: "id",
} as const;
type UserTable = keyof typeof tables;

const PAGE = 1000;
const LINK_SECONDS = 60 * 60;

/** Everything that FIT ID stores about the visitor, for the data export. */
export async function collectUserData() {
  const user = await requireUser();
  const supabase = await createClient();

  const readAll = async (table: UserTable) => {
    const rows: Record<string, unknown>[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .eq("user_id", user.id)
        .order(tables[table] as "user_id")
        .range(rows.length, rows.length + PAGE - 1);
      if (error) {
        console.error("[account] export failed", { table, code: error.code });
        throw new Error("Could not export the data");
      }
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  };
  const records = Object.fromEntries(
    await Promise.all(
      (Object.keys(tables) as UserTable[]).map(
        async (table) => [table, await readAll(table)] as const,
      ),
    ),
  );

  // Pictures are files, so the export carries links that work for an hour.
  const paths = [
    photoPath(user.id),
    ...records.try_on_sessions.map(({ id }) => resultPath(user.id, String(id))),
  ];
  const { data: links } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, LINK_SECONDS);

  return {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email },
    ...records,
    pictures_valid_for_one_hour: (links ?? []).flatMap(({ signedUrl }) =>
      signedUrl ? [signedUrl] : [],
    ),
  };
}

/**
 * Deletes try-on photos and pictures whose time has passed, and files of
 * people who withdrew their consent. See docs/VIRTUAL_TRY_ON.md.
 *
 *   npm run try-on:cleanup
 *
 * Has to run every day wherever Virtual Try-On is switched on.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types.ts";

const RESULT_DAYS = 7;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient<Database>(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function check(error: { message: string } | null) {
  if (!error) return;
  console.error(`Cleanup failed: ${error.message}`);
  process.exit(1);
}

let deleted = 0;
for (;;) {
  const { data, error } = await supabase.rpc("expired_try_on_files");
  check(error);
  if (!data?.length) break;
  const removal = await supabase.storage
    .from("try-on")
    .remove(data.map(({ name }) => name));
  check(removal.error);
  // Without this, files that cannot be deleted would repeat forever.
  if (!removal.data?.length) {
    check({ message: "the storage service deleted nothing" });
  }
  deleted += removal.data!.length;
}

const limit = new Date(Date.now() - RESULT_DAYS * 24 * 60 * 60 * 1000);
const { error } = await supabase
  .from("try_on_sessions")
  .delete()
  .eq("kept", false)
  .lt("created_at", limit.toISOString());
check(error);
console.log(`Deleted ${deleted} file(s).`);

import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv, promisify } from "node:util";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase/database.types";
// This module refuses any Supabase address that is not local.
import { supabaseUrl } from "./accounts";

const serviceKey =
  parseEnv(readFileSync(".env.import", "utf8")).SUPABASE_SERVICE_ROLE_KEY ?? "";

export const adminClient = () =>
  createClient<Database>(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

/** Runs the real import command against the local database. */
export async function runImport(...args: string[]) {
  const command = ["run", "-s", "catalog:import", "--", ...args];
  const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    SUPABASE_SERVICE_ROLE_KEY: serviceKey,
  };
  return promisify(execFile)("npm", command, { env }).then(
    ({ stdout }) => ({ ok: true, output: stdout }),
    (error: { stderr: string }) => ({ ok: false, output: error.stderr }),
  );
}

import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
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

/** Points the maintenance commands at the local database, never elsewhere. */
export const importEnvironment = () => ({
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
  SUPABASE_SERVICE_ROLE_KEY: serviceKey,
});

/** Runs the real import command against the local database. */
export async function runImport(...args: string[]) {
  const command = ["run", "-s", "catalog:import", "--", ...args];
  return promisify(execFile)("npm", command, {
    env: importEnvironment(),
  }).then(
    ({ stdout }) => ({ ok: true, output: stdout }),
    (error: { stderr: string }) => ({ ok: false, output: error.stderr }),
  );
}

/** The id of a demo product for Serbia. */
export async function productId(externalId: string) {
  const { data } = await adminClient()
    .from("products")
    .select("id")
    .eq("external_product_id", externalId)
    .eq("market", "RS")
    .single()
    .throwOnError();
  return data.id;
}

/** Does not exist. Tests that show it have to answer the request. */
export const testImageUrl = "https://images.fit-id.test/coat.jpg";

/** A product of its own, so that a test can change it freely. */
export async function createTestProduct({ tryOnImage = false } = {}) {
  const admin = adminClient();
  const slug = `test-${randomUUID()}`;
  const { data: brand } = await admin
    .from("brands")
    .insert({ slug, name: slug, status: "active", is_demo: true })
    .select("id")
    .single()
    .throwOnError();
  const { data: product } = await admin
    .from("products")
    .insert({
      brand_id: brand.id,
      external_product_id: "p",
      market: "ES",
      name: "Short-lived coat",
      category: "outerwear",
      department: "unisex",
      source: "demo",
    })
    .select("id")
    .single()
    .throwOnError();
  await admin
    .from("product_variants")
    .insert({ product_id: product.id, sku: "p-m", size_label: "M" })
    .throwOnError();
  if (tryOnImage) {
    await admin
      .from("product_images")
      .insert({
        product_id: product.id,
        image_url: testImageUrl,
        alt: "Test coat",
        rights: "Test image",
        allows_try_on: true,
      })
      .throwOnError();
  }
  return {
    id: product.id,
    hide: () =>
      admin
        .from("products")
        .update({ is_active: false })
        .eq("id", product.id)
        .throwOnError(),
    remove: async () => {
      await admin.from("products").delete().eq("id", product.id);
      await admin.from("brands").delete().eq("id", brand.id);
    },
  };
}

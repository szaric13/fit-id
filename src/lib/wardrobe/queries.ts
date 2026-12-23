import "server-only";
import { cache } from "react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import type { Product } from "@/lib/catalog/queries";
import { rowRange } from "@/lib/pagination";
import { getSuggestedSizes } from "@/lib/sizing/queries";
import { createClient } from "@/lib/supabase/server";
import type { WardrobeStatus } from "@/lib/wardrobe/definitions";

export const PAGE_SIZE = 24;

/** Notes and names are private, so only the error code is logged. */
export function wardrobeError(action: string, error: { code?: string }) {
  console.error(`[wardrobe] ${action} failed`, { code: error.code });
  return new Error(`Could not complete: ${action}`);
}

export async function getWardrobe(status: WardrobeStatus | null, page: number) {
  const user = await requireUser();
  const supabase = await createClient();
  let query = supabase
    .from("wardrobe_items")
    .select(
      `id, name, brand_name, category, is_demo, size_label, color, status,
       fit_feedback, purchased_at,
       products (product_images (image_url, alt, position))`,
      { count: "exact" },
    )
    .eq("user_id", user.id);
  if (status) query = query.eq("status", status);
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .order("position", { referencedTable: "products.product_images" })
    .range(...rowRange(page, PAGE_SIZE));
  // PGRST103: the page is past the end, for example after removing pieces.
  if (error && error.code !== "PGRST103") {
    throw wardrobeError("load wardrobe", error);
  }
  return { items: data ?? [], total: count ?? 0 };
}

export type WardrobeItem = Awaited<
  ReturnType<typeof getWardrobe>
>["items"][number];

/** Returns null when the piece does not exist or belongs to someone else. */
export const getWardrobeItem = cache(async (id: string) => {
  const user = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wardrobe_items")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw wardrobeError("load piece", error);
  return data;
});

export type WardrobeItemDetails = NonNullable<
  Awaited<ReturnType<typeof getWardrobeItem>>
>;

export async function isInWishlist(productId: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wishlist_items")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .maybeSingle();
  if (error) throw wardrobeError("check wishlist", error);
  return data !== null;
}

export async function getWishlist(page: number) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("wishlist_items")
    .select(
      `id, product_id, product_name, brand_name, is_demo,
       products (
         id, name, category, cut, stretch,
         product_images (image_url, alt, position),
         product_variants (
           size_label, price, currency, availability, position,
           product_measurements (measurement_type, value)
         )
       )`,
      { count: "exact" },
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .order("id")
    .order("position", { referencedTable: "products.product_images" })
    .order("position", { referencedTable: "products.product_variants" })
    .range(...rowRange(page, PAGE_SIZE));
  if (error && error.code !== "PGRST103") {
    throw wardrobeError("load wishlist", error);
  }

  // Access rules hide products that left the catalog, so they arrive as null.
  const items = (data ?? []).map((item) => ({
    ...item,
    products: item.products as typeof item.products | null,
  }));
  const sizes = await getSuggestedSizes(
    items.flatMap(({ products: product }) => (product ? [product] : [])),
  );
  return {
    items: items.map((item) => ({
      ...item,
      suggestedSize: sizes.get(item.product_id) ?? null,
    })),
    total: count ?? 0,
  };
}

export type WishlistItem = Awaited<
  ReturnType<typeof getWishlist>
>["items"][number];

/** One entry per size and color that the product comes in. */
export function variantOptions(product: Pick<Product, "product_variants">) {
  return product.product_variants.map(({ id, size_label: size, color }) => ({
    id,
    size,
    color,
    label: color ? `${size}, ${color}` : size,
  }));
}

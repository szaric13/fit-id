import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import type { CatalogFilters } from "@/lib/catalog/filters";
import type { Market } from "@/lib/catalog/definitions";
import { compareSizes } from "@/lib/catalog/size-order";
import { createClient } from "@/lib/supabase/server";

export const PAGE_SIZE = 12;

function catalogError(action: string, error: { code?: string }) {
  console.error(`[catalog] ${action} failed`, { code: error.code });
  return new Error(`Could not complete: ${action}`);
}

export async function getBrands() {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("brands")
    .select("slug, name, status, is_demo")
    .order("name");
  if (error) throw catalogError("load brands", error);
  return {
    active: data.filter((brand) => brand.status === "active"),
    comingSoon: data.filter((brand) => brand.status === "coming_soon"),
  };
}

export async function getFacets(market: Market) {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("catalog_facets", { p_market: market })
    .single();
  if (error) throw catalogError("load filters", error);
  return { sizes: data.sizes.sort(compareSizes), colors: data.colors.sort() };
}

export async function searchProducts(filters: CatalogFilters) {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_products", {
    p_market: filters.market,
    p_brand: filters.brand,
    p_department: filters.department,
    p_category: filters.category,
    p_cut: filters.cut,
    p_size: filters.size,
    p_color: filters.color,
    p_max_price: filters.maxPrice,
    p_in_stock: filters.inStock,
    p_sort: filters.sort,
    p_limit: PAGE_SIZE,
    p_offset: (filters.page - 1) * PAGE_SIZE,
  });
  if (error) throw catalogError("search products", error);
  return { products: data, total: data[0]?.total_count ?? 0 };
}

export type ProductSummary = Awaited<
  ReturnType<typeof searchProducts>
>["products"][number];

/** Returns null when the product does not exist or is no longer shown. */
export async function getProduct(id: string) {
  await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      `id, name, description, category, department, cut, material, stretch,
       market, product_url, source, source_updated_at, last_synced_at,
       brands (name, slug, is_demo),
       product_images (image_url, alt, position, allows_try_on),
       product_variants (
         id, size_label, color, price, currency, availability, position,
         product_measurements (measurement_type, value)
       )`,
    )
    .eq("id", id)
    .order("position", { referencedTable: "product_images" })
    .order("position", { referencedTable: "product_variants" })
    .maybeSingle();
  if (error) throw catalogError("load product", error);
  return data;
}

export type Product = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

import "server-only";
import { requireUser } from "@/lib/auth/user";
import type { Market } from "@/lib/catalog/definitions";
import { getFitProfile } from "@/lib/fit-profile/queries";
import type { LiveBody } from "@/lib/live-try-on/fit";
import { photoFor } from "@/lib/live-try-on/photo-fit";
import type { LiveProduct } from "@/lib/live-try-on/products";
import { getSuggestedSizes } from "@/lib/sizing/queries";
import { toSizeOptions } from "@/lib/sizing/size-options";
import { createClient } from "@/lib/supabase/server";

const MAX_PRODUCTS = 60;

export async function getLiveProducts(market: Market): Promise<LiveProduct[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      `id, name, category, cut, stretch, brands (name, is_demo),
       product_variants (
         size_label, color, position,
         product_measurements (measurement_type, value)
       )`,
    )
    .eq("market", market)
    .neq("category", "shoes")
    .order("name")
    .order("id")
    .order("position", { referencedTable: "product_variants" })
    .limit(MAX_PRODUCTS);
  if (error) {
    console.error("[live-try-on] load failed", { code: error.code });
    throw new Error("Could not load products for the live mirror");
  }

  const suggested = await getSuggestedSizes(data);
  return data.map((product) => ({
    id: product.id,
    name: product.name,
    brand: product.brands.name,
    isDemo: product.brands.is_demo,
    category: product.category as LiveProduct["category"],
    cut: product.cut as LiveProduct["cut"],
    colors: [
      ...new Set(
        product.product_variants.flatMap(({ color }) => (color ? [color] : [])),
      ),
    ],
    sizes: toSizeOptions(product.product_variants).map(
      ({ label, measurements: { chest, hips, length } }) => ({
        label,
        chest,
        hips,
        length,
      }),
    ),
    suggestedSize: suggested.get(product.id) ?? null,
    photo: photoFor(product.category as LiveProduct["category"], product.name),
  }));
}

/** The few measurements that change the drawing. */
export async function getLiveBody(): Promise<LiveBody> {
  const { measurements } = await getFitProfile();
  return {
    chest: measurements.chest?.value,
    hips: measurements.hips?.value,
    shoulder_width: measurements.shoulder_width?.value,
  };
}

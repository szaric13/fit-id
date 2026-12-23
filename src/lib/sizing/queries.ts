import "server-only";
import { requireUser } from "@/lib/auth/user";
import type { Category, cuts, stretchLevels } from "@/lib/catalog/definitions";
import type { Product } from "@/lib/catalog/queries";
import { getFitProfile, type FitProfile } from "@/lib/fit-profile/queries";
import { rowRange } from "@/lib/pagination";
import {
  recommendSize,
  type BodyMeasurement,
  type FitOutcome,
  type SizingInput,
} from "@/lib/sizing/recommend";
import { toSizeOptions } from "@/lib/sizing/size-options";
import { createClient } from "@/lib/supabase/server";

/** Error text can quote the submitted values, so only the code is logged. */
export function sizingError(action: string, error: { code?: string }) {
  console.error(`[sizing] ${action} failed`, { code: error.code });
  return new Error(`Could not complete: ${action}`);
}

type SizedProduct = Pick<Product, "id" | "category" | "cut" | "stretch"> & {
  product_variants: Pick<
    Product["product_variants"][number],
    "size_label" | "product_measurements"
  >[];
};

type Answers = Record<string, FitOutcome>;

/** What the visitor said about sizes: after trying on, and after buying. */
async function getAnswers(productIds: string[]) {
  const user = await requireUser();
  const supabase = await createClient();
  const [tried, owned] = await Promise.all([
    supabase
      .from("fit_feedback")
      .select("product_id, size_label, outcome")
      .eq("user_id", user.id)
      .in("product_id", productIds)
      .order("created_at"),
    supabase
      .from("wardrobe_items")
      .select("product_id, size_label, outcome:fit_feedback")
      .eq("user_id", user.id)
      .in("product_id", productIds)
      .not("fit_feedback", "is", null)
      // The latest answer comes last and replaces earlier ones.
      .order("updated_at"),
  ]);
  if (tried.error) throw sizingError("load feedback", tried.error);
  if (owned.error) throw sizingError("load wardrobe answers", owned.error);

  // The database limits these columns to the values that the type names.
  const forProduct = (
    rows: { product_id: string | null; size_label: string; outcome: unknown }[],
    id: string,
  ): Answers =>
    Object.fromEntries(
      rows
        .filter((row) => row.product_id === id)
        .map((row) => [row.size_label, row.outcome as FitOutcome]),
    );
  return (id: string) => ({
    tried: forProduct(tried.data, id),
    owned: forProduct(owned.data, id),
  });
}

function adviseOn(
  product: SizedProduct,
  profile: FitProfile,
  { tried, owned }: { tried: Answers; owned: Answers },
) {
  return recommendSize({
    category: product.category as Category,
    cut: product.cut as keyof typeof cuts | null,
    stretch: product.stretch as keyof typeof stretchLevels | null,
    sizes: toSizeOptions(product.product_variants),
    body: profile.measurements as Record<string, BodyMeasurement>,
    preferredFit: profile.preferredFit as SizingInput["preferredFit"],
    preferredComfort:
      profile.preferredComfort as SizingInput["preferredComfort"],
    // Wearing a piece at home says more than trying it on once.
    feedback: { ...tried, ...owned },
  });
}

/**
 * Always calculated from the current measurements, so it can never show a size
 * for an older profile. `asked` tells whether the visitor requested it before.
 */
export async function getSizeAdvice(product: Product) {
  const user = await requireUser();
  const supabase = await createClient();
  const [profile, answersFor, saved] = await Promise.all([
    getFitProfile(),
    getAnswers([product.id]),
    supabase
      .from("fit_recommendations")
      .select("id")
      .eq("user_id", user.id)
      .eq("product_id", product.id)
      .maybeSingle(),
  ]);
  if (saved.error) throw sizingError("load suggestion", saved.error);

  const answers = answersFor(product.id);
  return {
    result: adviseOn(product, profile, answers),
    ...answers,
    units: profile.units,
    asked: saved.data !== null,
  };
}

export type SizeAdvice = Awaited<ReturnType<typeof getSizeAdvice>>;

/** Suggested sizes for a list. Products without a suggestion are left out. */
export async function getSuggestedSizes(products: SizedProduct[]) {
  const sizes = new Map<string, string>();
  if (products.length === 0) return sizes;
  const [profile, answersFor] = await Promise.all([
    getFitProfile(),
    getAnswers(products.map(({ id }) => id)),
  ]);
  for (const product of products) {
    const result = adviseOn(product, profile, answersFor(product.id));
    if (result.status === "recommended") sizes.set(product.id, result.size);
  }
  return sizes;
}

export const HISTORY_PAGE_SIZE = 24;

export async function getSizeHistory(page: number) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("fit_recommendations")
    .select(
      `id, product_id, recommended_size, confidence, updated_at,
       products (name, brands (name, is_demo))`,
      { count: "exact" },
    )
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .order("id")
    .range(...rowRange(page, HISTORY_PAGE_SIZE));
  // PGRST103: the page is past the end, for example after removing entries.
  if (error && error.code !== "PGRST103") {
    throw sizingError("load history", error);
  }
  return {
    // Access rules hide products that left the catalog: they arrive as null.
    items: (data ?? []).map((item) => ({
      ...item,
      products: item.products as typeof item.products | null,
    })),
    total: count ?? 0,
  };
}

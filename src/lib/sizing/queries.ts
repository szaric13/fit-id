import "server-only";
import { requireUser } from "@/lib/auth/user";
import type { Category, cuts, stretchLevels } from "@/lib/catalog/definitions";
import type { Product } from "@/lib/catalog/queries";
import { getFitProfile } from "@/lib/fit-profile/queries";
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

/**
 * Always calculated from the current measurements, so it can never show a size
 * for an older profile. `asked` tells whether the visitor requested it before.
 */
export async function getSizeAdvice(product: Product) {
  const user = await requireUser();
  const supabase = await createClient();
  const [profile, saved, feedbackRows] = await Promise.all([
    getFitProfile(),
    supabase
      .from("fit_recommendations")
      .select("id")
      .eq("user_id", user.id)
      .eq("product_id", product.id)
      .maybeSingle(),
    supabase
      .from("fit_feedback")
      .select("size_label, outcome")
      .eq("user_id", user.id)
      .eq("product_id", product.id)
      .order("created_at"),
  ]);
  if (saved.error) throw sizingError("load suggestion", saved.error);
  if (feedbackRows.error)
    throw sizingError("load feedback", feedbackRows.error);

  // The database limits these columns to the values that the types name.
  const feedback = Object.fromEntries(
    feedbackRows.data.map((row) => [row.size_label, row.outcome as FitOutcome]),
  );
  const result = recommendSize({
    category: product.category as Category,
    cut: product.cut as keyof typeof cuts | null,
    stretch: product.stretch as keyof typeof stretchLevels | null,
    sizes: toSizeOptions(product.product_variants),
    body: profile.measurements as Record<string, BodyMeasurement>,
    preferredFit: profile.preferredFit as SizingInput["preferredFit"],
    preferredComfort:
      profile.preferredComfort as SizingInput["preferredComfort"],
    feedback,
  });
  return {
    result,
    feedback,
    units: profile.units,
    asked: saved.data !== null,
  };
}

export type SizeAdvice = Awaited<ReturnType<typeof getSizeAdvice>>;

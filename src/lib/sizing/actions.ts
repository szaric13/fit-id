"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import { keysOf } from "@/lib/catalog/definitions";
import { getProduct } from "@/lib/catalog/queries";
import { invalid, textValues } from "@/lib/form-errors";
import type { FormState } from "@/lib/form-state";
import { fitOutcomes } from "@/lib/sizing/definitions";
import { getSizeAdvice, sizingError } from "@/lib/sizing/queries";
import { RULES_VERSION } from "@/lib/sizing/rules";
import { createClient } from "@/lib/supabase/server";

const PRODUCT_GONE: FormState = {
  status: "error",
  message: "This product is no longer available.",
};

const productFrom = (formData: FormData) =>
  getProduct(String(formData.get("productId") ?? ""));

export async function findMySize(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const product = await productFrom(formData);
  if (!product) return PRODUCT_GONE;

  const { result } = await getSizeAdvice(product);
  const suggested = result.status === "recommended" ? result : null;
  if (suggested || result.status === "no_size") {
    const supabase = await createClient();
    const { error } = await supabase.from("fit_recommendations").upsert(
      {
        user_id: user.id,
        product_id: product.id,
        recommended_size: suggested?.size ?? null,
        confidence: suggested?.confidence ?? null,
        // Only codes, so body measurements stay in one table.
        explanation: suggested
          ? {
              alternative: suggested.alternative?.size ?? null,
              compared: suggested.comparisons.map(({ type }) => type),
              reasons: suggested.reasons.map(({ code }) => code),
            }
          : { reason: result.status === "no_size" ? result.reason : null },
        rules_version: RULES_VERSION,
      },
      { onConflict: "user_id,product_id" },
    );
    if (error) {
      sizingError("save suggestion", error);
      return {
        status: "error",
        message: "Your size was not worked out. Try again in a moment.",
      };
    }
  }
  refresh();
  return { status: "success" };
}

const feedbackSchema = z.object({
  size: z.string().min(1, "Choose the size you tried."),
  outcome: z.enum(keysOf(fitOutcomes), { error: "Choose how it fits." }),
});

export async function saveFitFeedback(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = feedbackSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const product = await productFrom(formData);
  if (!product) return PRODUCT_GONE;

  const { size, outcome } = parsed.data;
  if (!product.product_variants.some((v) => v.size_label === size)) {
    return {
      status: "error",
      fieldErrors: { size: ["This product does not come in that size."] },
      values: textValues(formData),
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("fit_feedback").upsert(
    {
      user_id: user.id,
      product_id: product.id,
      size_label: size,
      outcome,
    },
    { onConflict: "user_id,product_id,size_label" },
  );
  if (error) {
    sizingError("save feedback", error);
    return {
      status: "error",
      message: "Your answer was not saved. Try again in a moment.",
      values: textValues(formData),
    };
  }
  refresh();
  return { status: "success", message: "Saved." };
}

export async function removeFitFeedback(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const product = await productFrom(formData);
  if (!product) return PRODUCT_GONE;

  const supabase = await createClient();
  const { error } = await supabase
    .from("fit_feedback")
    .delete()
    .eq("user_id", user.id)
    .eq("product_id", product.id)
    .eq("size_label", String(formData.get("size") ?? ""));
  if (error) {
    sizingError("remove feedback", error);
    return {
      status: "error",
      message: "Your answer was not removed. Try again in a moment.",
    };
  }
  refresh();
  return { status: "success", message: "Removed." };
}

/** Removes one saved suggestion, or all of them when no id is sent. */
export async function clearSizeHistory(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const supabase = await createClient();
  const id = formData.get("suggestionId");
  let query = supabase
    .from("fit_recommendations")
    .delete()
    .eq("user_id", user.id);
  if (id !== null) query = query.eq("id", String(id));
  const { error } = await query;
  if (error) {
    sizingError("clear history", error);
    return {
      status: "error",
      message: "Nothing was removed. Try again in a moment.",
    };
  }
  revalidatePath("/app", "layout");
  return { status: "success", message: "Removed." };
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/user";
import { getProduct } from "@/lib/catalog/queries";
import { invalid, textValues } from "@/lib/form-errors";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import {
  getWardrobeItem,
  variantOptions,
  wardrobeError,
} from "@/lib/wardrobe/queries";
import { catalogPieceSchema, ownPieceSchema } from "@/lib/wardrobe/validation";

const PRODUCT_GONE: FormState = {
  status: "error",
  message: "This product is no longer available. Reload the page.",
};

const field = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");

function failed(
  action: string,
  error: { code?: string },
  formData: FormData,
): FormState {
  wardrobeError(action, error);
  return {
    status: "error",
    message: "Your change was not saved. Try again in a moment.",
    values: textValues(formData),
  };
}

/** Wardrobe, wishlist and product pages all show parts of the same data. */
const refreshApp = () => revalidatePath("/app", "layout");

/** The columns that describe the piece, or the state to show instead. */
async function readPiece(formData: FormData, productId: string | null) {
  const now = new Date();
  const fields = Object.fromEntries(formData);

  if (formData.has("variantId")) {
    const product = productId ? await getProduct(productId) : null;
    if (!product) return { problem: PRODUCT_GONE };
    const parsed = catalogPieceSchema(now).safeParse(fields);
    if (!parsed.success) return { problem: invalid(parsed.error, formData) };
    const variant = variantOptions(product).find(
      ({ id }) => id === parsed.data.variantId,
    );
    if (!variant) return { problem: PRODUCT_GONE };
    return {
      common: parsed.data,
      piece: {
        product_id: product.id,
        name: product.name,
        brand_name: product.brands.name,
        category: product.category,
        is_demo: product.brands.is_demo,
        size_label: variant.size,
        color: variant.color,
      },
    };
  }

  const parsed = ownPieceSchema(now).safeParse(fields);
  if (!parsed.success) return { problem: invalid(parsed.error, formData) };
  const { name, brand, category, size, color } = parsed.data;
  return {
    common: parsed.data,
    piece: { name, brand_name: brand, category, size_label: size, color },
  };
}

export async function saveWardrobeItem(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const itemId = field(formData, "itemId");
  const existing = itemId ? await getWardrobeItem(itemId) : null;
  if (itemId && !existing) {
    return { status: "error", message: "This piece no longer exists." };
  }

  const productId = existing
    ? existing.product_id
    : field(formData, "productId") || null;
  const { problem, common, piece } = await readPiece(formData, productId);
  if (problem) return problem;

  const row = {
    ...piece,
    status: common.status,
    fit_feedback: common.fitFeedback,
    purchased_at: common.purchasedAt,
    note: common.note,
  };
  const supabase = await createClient();
  const { error } = existing
    ? await supabase
        .from("wardrobe_items")
        .update(row)
        .eq("id", existing.id)
        .eq("user_id", user.id)
    : await supabase
        .from("wardrobe_items")
        .insert({ ...row, user_id: user.id });
  if (error) return failed("save piece", error, formData);

  if (productId && formData.get("leaveWishlist") === "1") {
    const { error: wishlistError } = await supabase
      .from("wishlist_items")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId);
    // The piece is saved. The product simply stays visible in the wishlist.
    if (wishlistError) wardrobeError("leave wishlist", wishlistError);
  }
  refreshApp();
  redirect("/app/wardrobe");
}

export async function deleteWardrobeItem(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("wardrobe_items")
    .delete()
    .eq("id", field(formData, "itemId"))
    .eq("user_id", user.id);
  if (error) return failed("remove piece", error, formData);
  refreshApp();
  redirect("/app/wardrobe");
}

export async function addToWishlist(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const product = await getProduct(field(formData, "productId"));
  if (!product) return PRODUCT_GONE;
  const supabase = await createClient();
  const { error } = await supabase.from("wishlist_items").upsert(
    {
      user_id: user.id,
      product_id: product.id,
      product_name: product.name,
      brand_name: product.brands.name,
      is_demo: product.brands.is_demo,
    },
    // Saving twice, for example from two tabs, changes nothing.
    { onConflict: "user_id,product_id", ignoreDuplicates: true },
  );
  if (error) return failed("add to wishlist", error, formData);
  refreshApp();
  return { status: "success", message: "Saved to your wishlist." };
}

export async function removeFromWishlist(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("wishlist_items")
    .delete()
    .eq("user_id", user.id)
    .eq("product_id", field(formData, "productId"));
  if (error) return failed("remove from wishlist", error, formData);
  refreshApp();
  return { status: "success", message: "Removed from your wishlist." };
}

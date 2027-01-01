"use client";

import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { SelectField } from "@/components/forms/select-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/form-state";
import { fitOutcomes } from "@/lib/sizing/definitions";
import { saveWardrobeItem } from "@/lib/wardrobe/actions";
import {
  wardrobeCategories,
  wardrobeStatuses,
} from "@/lib/wardrobe/definitions";
import { useFormAction } from "@/lib/use-form-action";

type PieceFormProps = {
  /** Set when an existing piece is edited. */
  itemId?: string;
  /** Set for catalog products: name, brand and category are then fixed. */
  product?: {
    id: string;
    variants: { id: string; label: string }[];
    inWishlist: boolean;
  };
  saved?: Record<string, string>;
};

export function PieceForm({ itemId, product, saved = {} }: PieceFormProps) {
  const [state, action, pending] = useFormAction(
    saveWardrobeItem,
    initialFormState,
  );
  const errors = state.fieldErrors;
  /** Shared by every field: its name, last value and error. */
  const field = (name: string, fallback = "") => ({
    name,
    id: name,
    defaultValue: state.values?.[name] ?? saved[name] ?? fallback,
    errors: errors?.[name],
  });
  /** A select ignores a new defaultValue, so its key applies it. */
  const select = (name: string, fallback?: string) => {
    const props = field(name, fallback);
    return { key: `${name}-${props.defaultValue}`, props };
  };

  const variant = select("variantId");
  const category = select("category");
  const status = select("status", "owned");
  const fit = select("fitFeedback");

  return (
    <form action={action} noValidate className="grid max-w-2xl gap-6">
      {itemId ? <input type="hidden" name="itemId" value={itemId} /> : null}
      {product ? (
        <>
          <input type="hidden" name="productId" value={product.id} />
          <SelectField
            key={variant.key}
            {...variant.props}
            label="Size and color"
            placeholder="Choose one"
            options={Object.fromEntries(
              product.variants.map(({ id, label }) => [id, label]),
            )}
            required
          />
        </>
      ) : (
        <>
          <FormField
            {...field("name")}
            label="Name"
            hint="For example, black denim jacket."
            autoComplete="off"
            required
          />
          <div className="grid gap-6 md:grid-cols-2">
            <FormField
              {...field("brand")}
              label="Brand (optional)"
              autoComplete="off"
            />
            <SelectField
              key={category.key}
              {...category.props}
              label="Category"
              placeholder="Choose one"
              options={wardrobeCategories}
              required
            />
            <FormField
              {...field("size")}
              label="Size"
              autoComplete="off"
              required
            />
            <FormField
              {...field("color")}
              label="Color (optional)"
              autoComplete="off"
            />
          </div>
        </>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <SelectField
          key={status.key}
          {...status.props}
          label="Status"
          options={wardrobeStatuses}
        />
        <FormField
          {...field("purchasedAt")}
          type="date"
          label="Bought on (optional)"
        />
      </div>
      <SelectField
        key={fit.key}
        {...fit.props}
        label="How it fits (optional)"
        placeholder="Not sure yet"
        options={fitOutcomes}
      />
      <TextareaField {...field("note")} label="Note (optional)" />
      {product?.inWishlist ? (
        <label className="flex w-fit items-center gap-3">
          <input
            type="checkbox"
            name="leaveWishlist"
            value="1"
            // An unticked box sends nothing, so look whether anything was sent.
            defaultChecked={!state.values || "leaveWishlist" in state.values}
            className="size-5 accent-primary"
          />
          Remove it from my wishlist
        </label>
      ) : null}
      <div className="flex flex-wrap items-center gap-5">
        <Button type="submit" pending={pending}>
          {pending ? "Saving…" : itemId ? "Save changes" : "Add to wardrobe"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

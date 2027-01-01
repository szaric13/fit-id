"use client";

import { Heart } from "lucide-react";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { passFocusOn } from "@/lib/focus";
import { initialFormState, type FormState } from "@/lib/form-state";
import { addToWishlist, removeFromWishlist } from "@/lib/wardrobe/actions";
import { useFormAction } from "@/lib/use-form-action";

/** The form says what it was showing, so a stale page cannot do the reverse. */
function toggle(previous: FormState, formData: FormData) {
  return formData.get("saved") === "1"
    ? removeFromWishlist(previous, formData)
    : addToWishlist(previous, formData);
}

type WishlistButtonProps = { productId: string; saved: boolean };

export function WishlistButton({ productId, saved }: WishlistButtonProps) {
  const [state, action, pending] = useFormAction(toggle, initialFormState);

  return (
    <form ref={passFocusOn} action={action} className="grid gap-2">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="saved" value={saved ? "1" : "0"} />
      <Button type="submit" variant="outline" pending={pending}>
        <Heart
          strokeWidth={1.5}
          className={saved ? "fill-current" : undefined}
          aria-hidden
        />
        {saved ? "Remove from wishlist" : "Save to wishlist"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

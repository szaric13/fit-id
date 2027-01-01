"use client";

import { FormMessage } from "@/components/forms/form-message";
import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import { passFocusOn } from "@/lib/focus";
import { initialFormState, type FormState } from "@/lib/form-state";
import { removeFitFeedback, saveFitFeedback } from "@/lib/sizing/actions";
import { fitOutcomes } from "@/lib/sizing/definitions";
import type { FitOutcome } from "@/lib/sizing/recommend";
import { useFormAction } from "@/lib/use-form-action";

type FitFeedbackFormProps = {
  productId: string;
  sizes: string[];
  feedback: Record<string, FitOutcome>;
};

/** Both buttons share one state, so only the latest result is shown. */
function saveOrRemove(previous: FormState, formData: FormData) {
  return formData.get("intent") === "remove"
    ? removeFitFeedback(previous, formData)
    : saveFitFeedback(previous, formData);
}

export function FitFeedbackForm({
  productId,
  sizes,
  feedback,
}: FitFeedbackFormProps) {
  const [state, action, pending] = useFormAction(
    saveOrRemove,
    initialFormState,
  );
  const given = sizes.filter((size) => feedback[size]);

  return (
    <div className="grid gap-5">
      {given.length > 0 ? (
        <ul className="grid gap-1">
          {given.map((size) => (
            <li key={size} className="flex items-center justify-between gap-4">
              <span>
                {size}: {fitOutcomes[feedback[size]].toLowerCase()}
              </span>
              <form ref={passFocusOn} action={action}>
                <input type="hidden" name="productId" value={productId} />
                <input type="hidden" name="size" value={size} />
                <Button
                  type="submit"
                  name="intent"
                  value="remove"
                  variant="ghost"
                  pending={pending}
                  aria-label={`Remove your answer for size ${size}`}
                >
                  Remove
                </Button>
              </form>
            </li>
          ))}
        </ul>
      ) : null}
      <form action={action} noValidate className="grid gap-5">
        <input type="hidden" name="productId" value={productId} />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            key={`size-${state.values?.size}`}
            id="feedback-size"
            name="size"
            label="Size you tried"
            placeholder="Choose one"
            options={Object.fromEntries(sizes.map((size) => [size, size]))}
            required
            defaultValue={state.values?.size}
            errors={state.fieldErrors?.size}
          />
          <SelectField
            key={`outcome-${state.values?.outcome}`}
            id="feedback-outcome"
            name="outcome"
            label="How it fits"
            placeholder="Choose one"
            options={fitOutcomes}
            required
            defaultValue={state.values?.outcome}
            errors={state.fieldErrors?.outcome}
          />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" variant="outline" pending={pending}>
            {pending ? "Saving…" : "Save answer"}
          </Button>
          <FormMessage state={state} />
        </div>
      </form>
    </div>
  );
}

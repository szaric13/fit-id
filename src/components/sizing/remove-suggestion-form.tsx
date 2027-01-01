"use client";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { passFocusOn } from "@/lib/focus";
import { initialFormState } from "@/lib/form-state";
import { clearSizeHistory } from "@/lib/sizing/actions";
import { useFormAction } from "@/lib/use-form-action";

type RemoveSuggestionFormProps = { id: string; name: string };

export function RemoveSuggestionForm({ id, name }: RemoveSuggestionFormProps) {
  const [state, action, pending] = useFormAction(
    clearSizeHistory,
    initialFormState,
  );

  return (
    <form ref={passFocusOn} action={action}>
      <input type="hidden" name="suggestionId" value={id} />
      <Button
        type="submit"
        variant="ghost"
        pending={pending}
        aria-label={`Remove the suggestion for ${name}`}
      >
        Remove
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

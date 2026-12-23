"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/form-state";
import { clearSizeHistory } from "@/lib/sizing/actions";

type RemoveSuggestionFormProps = { id: string; name: string };

export function RemoveSuggestionForm({ id, name }: RemoveSuggestionFormProps) {
  const [state, action, pending] = useActionState(
    clearSizeHistory,
    initialFormState,
  );

  return (
    <form action={action}>
      <input type="hidden" name="suggestionId" value={id} />
      <Button
        type="submit"
        variant="ghost"
        disabled={pending}
        aria-label={`Remove the suggestion for ${name}`}
      >
        Remove
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

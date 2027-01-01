"use client";

import { useId, useState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { passFocusOn } from "@/lib/focus";
import { initialFormState, type FormState } from "@/lib/form-state";
import { useFormAction } from "@/lib/use-form-action";

type ConfirmFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  fields?: Record<string, string>;
  label: string;
  question: string;
  confirmLabel: string;
};

/** A button for something that cannot be undone: it asks once more first. */
export function ConfirmForm({
  action,
  fields = {},
  label,
  question,
  confirmLabel,
}: ConfirmFormProps) {
  const questionId = useId();
  const [asking, setAsking] = useState(false);
  const [kept, setKept] = useState(false);
  const [state, formAction, pending] = useFormAction(action, initialFormState);

  if (!asking) {
    return (
      // After "Keep", focus returns here instead of to the top of the page.
      <Button
        type="button"
        variant="ghost"
        autoFocus={kept}
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
    );
  }

  return (
    <form ref={passFocusOn} action={formAction} className="grid gap-4">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <p id={questionId}>{question}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          variant="destructive"
          pending={pending}
          aria-describedby={questionId}
        >
          {pending ? "Removing…" : confirmLabel}
        </Button>
        {/* Focus lands on the safe choice. */}
        <Button
          type="button"
          variant="outline"
          autoFocus
          aria-describedby={questionId}
          onClick={() => {
            setKept(true);
            setAsking(false);
          }}
        >
          Keep
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

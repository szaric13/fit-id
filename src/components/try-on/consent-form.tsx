"use client";

import { CheckboxField } from "@/components/forms/checkbox-field";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { passFocusOn } from "@/lib/focus";
import { initialFormState } from "@/lib/form-state";
import { giveTryOnConsent } from "@/lib/try-on/actions";
import { useFormAction } from "@/lib/use-form-action";

export function ConsentForm({ consent }: { consent: string }) {
  const [state, action, pending] = useFormAction(
    giveTryOnConsent,
    initialFormState,
  );

  return (
    <form
      ref={passFocusOn}
      action={action}
      noValidate
      className="grid max-w-2xl gap-5"
    >
      <CheckboxField
        name="adult"
        label="I am 18 or older, and I will only use photos of myself."
        required
        errors={state.fieldErrors?.adult}
      />
      <CheckboxField
        name="processing"
        label={consent}
        required
        errors={state.fieldErrors?.processing}
      />
      <div className="mt-2 flex flex-wrap items-center gap-5">
        <Button type="submit" pending={pending}>
          {pending ? "Saving…" : "Agree and continue"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

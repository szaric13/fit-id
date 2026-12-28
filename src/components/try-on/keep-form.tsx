"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { passFocusOn } from "@/lib/focus";
import { initialFormState } from "@/lib/form-state";
import { keepTryOn } from "@/lib/try-on/actions";

export function KeepForm({ sessionId }: { sessionId: string }) {
  const [state, action, pending] = useActionState(keepTryOn, initialFormState);

  return (
    <form
      ref={passFocusOn}
      action={action}
      className="grid justify-items-start gap-3"
    >
      <input type="hidden" name="sessionId" value={sessionId} />
      <Button type="submit" pending={pending}>
        Keep this picture
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

"use client";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { setMarketingConsent } from "@/lib/account/actions";
import { initialFormState } from "@/lib/form-state";
import { useFormAction } from "@/lib/use-form-action";

export function MarketingForm({ granted }: { granted: boolean }) {
  const [state, action, pending] = useFormAction(
    setMarketingConsent,
    initialFormState,
  );

  return (
    <form action={action} className="grid justify-items-start gap-4">
      <input type="hidden" name="granted" value={granted ? "0" : "1"} />
      <Button type="submit" variant="outline" pending={pending}>
        {granted ? "Stop sending me news" : "Send me news"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}

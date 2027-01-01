"use client";

import { useEffect, useRef } from "react";
import { PasswordField } from "@/components/auth/password-field";
import { CheckboxField } from "@/components/forms/checkbox-field";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { deleteAccount } from "@/lib/account/actions";
import { initialFormState } from "@/lib/form-state";
import { useFormAction } from "@/lib/use-form-action";

export function DeleteAccountForm() {
  const [state, action, pending] = useFormAction(
    deleteAccount,
    initialFormState,
  );
  const deleted = state.status === "success";

  const leaveForm = useRef<HTMLFormElement>(null);

  useEffect(() => {
    // A full page load: normal navigation keeps private pages in memory.
    if (deleted) leaveForm.current?.submit();
  }, [deleted]);

  return (
    <>
      <form ref={leaveForm} action="/auth/logout" method="post" hidden>
        <input type="hidden" name="scope" value="deleted" />
      </form>
      <form action={action} noValidate className="grid max-w-md gap-6">
        <PasswordField
          id="delete-current-password"
          name="currentPassword"
          label="Your password"
          autoComplete="current-password"
          required
          errors={state.fieldErrors?.currentPassword}
        />
        <CheckboxField
          name="understood"
          label="I understand that my account and all my data are deleted for good."
          required
          errors={state.fieldErrors?.understood}
        />
        <Button
          type="submit"
          variant="destructive"
          pending={pending || deleted}
          className="justify-self-start"
        >
          {pending || deleted ? "Deleting…" : "Delete my account"}
        </Button>
        <FormMessage state={state} />
      </form>
    </>
  );
}

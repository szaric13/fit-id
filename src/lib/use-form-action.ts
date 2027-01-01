"use client";

import { useActionState } from "react";
import { unstable_rethrow as rethrowNavigation } from "next/navigation";
import { textValues, type FormState } from "@/lib/form-state";

const NO_ANSWER =
  "We could not finish this. Check your connection and try again in a moment.";

/**
 * `useActionState` for a form. Without a connection, or when the server fails,
 * an action throws, and React would replace the whole page by an error. Here
 * the form stays, with a message and everything that was typed.
 */
export function useFormAction<State extends FormState>(
  action: (previous: Awaited<State>, formData: FormData) => Promise<State>,
  initialState: Awaited<State>,
) {
  return useActionState(
    async (previous: Awaited<State>, formData: FormData): Promise<State> => {
      try {
        return await action(previous, formData);
      } catch (error) {
        // A redirect after success arrives as an error as well.
        rethrowNavigation(error);
        const values = Object.fromEntries(
          Object.entries(textValues(formData)).filter(
            ([name]) => !/password/i.test(name),
          ),
        );
        return {
          status: "error",
          message: NO_ANSWER,
          values,
          // The name that the forms for signing in use.
          email: values.email,
        } as FormState as State;
      }
    },
    initialState,
  );
}

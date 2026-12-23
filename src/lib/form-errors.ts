import { z } from "zod";
import type { FormState } from "@/lib/form-state";

/** The submitted text fields, without the ones React adds. */
export function textValues(formData: FormData) {
  return Object.fromEntries(
    [...formData].filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && !entry[0].startsWith("$"),
    ),
  );
}

export function invalid(error: z.ZodError, formData: FormData): FormState {
  return {
    status: "error",
    fieldErrors: z.flattenError(error).fieldErrors,
    values: textValues(formData),
  };
}

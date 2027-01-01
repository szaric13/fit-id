import { z } from "zod";
import { textValues, type FormState } from "@/lib/form-state";

export function invalid(error: z.ZodError, formData: FormData): FormState {
  return {
    status: "error",
    fieldErrors: z.flattenError(error).fieldErrors,
    values: textValues(formData),
  };
}

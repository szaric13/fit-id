export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  /** Echoed back after an error so nothing has to be typed again. */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };

/** The submitted text fields, without the ones React adds. */
export function textValues(formData: FormData) {
  return Object.fromEntries(
    [...formData].filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && !entry[0].startsWith("$"),
    ),
  );
}

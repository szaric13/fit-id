export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  /** Echoed back after an error so nothing has to be typed again. */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };

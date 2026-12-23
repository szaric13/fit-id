export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  /** Echoed back so the visitor does not have to type it again. */
  email?: string;
  /** Set when the account exists but its email is not confirmed yet. */
  needsConfirmation?: boolean;
};

export const initialFormState: FormState = { status: "idle" };

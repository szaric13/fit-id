import type { FormState } from "@/lib/form-state";

export type AuthFormState = FormState & {
  /** Echoed back so the visitor does not have to type it again. */
  email?: string;
  /** Set when the account exists but its email is not confirmed yet. */
  needsConfirmation?: boolean;
};

export const initialAuthState: AuthFormState = { status: "idle" };

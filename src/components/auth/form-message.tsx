import type { FormState } from "@/lib/auth/form-state";
import { cn } from "@/lib/utils";

/** Always rendered, so screen readers announce the text when it appears. */
export function FormMessage({ state }: { state: FormState }) {
  return (
    <p
      role="status"
      className={cn(
        "empty:hidden",
        state.status === "error" ? "text-destructive" : "text-foreground",
      )}
    >
      {state.message}
    </p>
  );
}

"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { saveUnits } from "@/lib/fit-profile/actions";
import type { UnitSystem } from "@/lib/fit-profile/units";
import { initialFormState } from "@/lib/form-state";

const choices: { value: UnitSystem; label: string }[] = [
  { value: "metric", label: "cm, kg" },
  { value: "imperial", label: "in, lb" },
];

export function UnitsForm({ units }: { units: UnitSystem }) {
  const [state, action, pending] = useActionState(saveUnits, initialFormState);

  return (
    <form action={action}>
      <div role="group" aria-label="Units" className="flex">
        {choices.map(({ value, label }) => (
          <Button
            key={value}
            type="submit"
            name="units"
            value={value}
            variant={units === value ? "default" : "outline"}
            aria-pressed={units === value}
            disabled={pending}
            className="first:rounded-r-none last:rounded-l-none"
          >
            {label}
          </Button>
        ))}
      </div>
      <FormMessage state={state} />
    </form>
  );
}

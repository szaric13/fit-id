"use client";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { saveUnits } from "@/lib/fit-profile/actions";
import type { UnitSystem } from "@/lib/fit-profile/units";
import { initialFormState } from "@/lib/form-state";
import { useFormAction } from "@/lib/use-form-action";

const choices: { value: UnitSystem; label: string }[] = [
  { value: "metric", label: "cm, kg" },
  { value: "imperial", label: "in, lb" },
];

export function UnitsForm({ units }: { units: UnitSystem }) {
  const [state, action, pending] = useFormAction(saveUnits, initialFormState);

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
            pending={pending}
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

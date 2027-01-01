"use client";

import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import { saveProfile } from "@/lib/fit-profile/actions";
import {
  preferredComforts,
  preferredFits,
} from "@/lib/fit-profile/definitions";
import type { FitProfile } from "@/lib/fit-profile/queries";
import { fromStored, unitLabels } from "@/lib/fit-profile/units";
import { initialFormState } from "@/lib/form-state";
import { useFormAction } from "@/lib/use-form-action";

export function ProfileForm({ profile }: { profile: FitProfile }) {
  const [state, action, pending] = useFormAction(
    saveProfile,
    initialFormState,
  );
  const { units, heightCm, weightKg } = profile;
  const labels = unitLabels[units];
  const errors = state.fieldErrors;

  const saved: Record<string, string> = {
    displayName: profile.displayName ?? "",
    height:
      heightCm === null ? "" : String(fromStored(heightCm, "length", units)),
    weight:
      weightKg === null ? "" : String(fromStored(weightKg, "weight", units)),
    preferredFit: profile.preferredFit ?? "",
    preferredComfort: profile.preferredComfort ?? "",
  };
  const value = (name: string) => state.values?.[name] ?? saved[name];

  return (
    <form
      action={action}
      noValidate
      className="grid gap-6 md:max-w-2xl md:grid-cols-2"
    >
      <input type="hidden" name="units" value={units} />
      <div className="md:col-span-2">
        <FormField
          name="displayName"
          label="Name"
          autoComplete="given-name"
          defaultValue={value("displayName")}
          errors={errors?.displayName}
        />
      </div>
      <FormField
        name="height"
        label={`Height (${labels.length})`}
        inputMode="decimal"
        autoComplete="off"
        hint={units === "imperial" ? "5 ft 10 in is 70 in." : undefined}
        defaultValue={value("height")}
        errors={errors?.height}
      />
      <FormField
        name="weight"
        label={`Weight (${labels.weight})`}
        inputMode="decimal"
        autoComplete="off"
        defaultValue={value("weight")}
        errors={errors?.weight}
      />
      {/* A select ignores a new defaultValue, so the key applies it. */}
      <SelectField
        key={`fit-${value("preferredFit")}`}
        id="preferredFit"
        name="preferredFit"
        label="Preferred fit"
        placeholder="No preference"
        options={preferredFits}
        defaultValue={value("preferredFit")}
        errors={errors?.preferredFit}
      />
      <SelectField
        key={`comfort-${value("preferredComfort")}`}
        id="preferredComfort"
        name="preferredComfort"
        label="How clothes should feel"
        placeholder="No preference"
        options={preferredComforts}
        defaultValue={value("preferredComfort")}
        errors={errors?.preferredComfort}
      />
      <div className="flex flex-wrap items-center gap-5 md:col-span-2">
        <Button type="submit" pending={pending}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

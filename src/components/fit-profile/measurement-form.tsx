"use client";

import { FormField } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import { deleteMeasurement, saveMeasurement } from "@/lib/fit-profile/actions";
import {
  confidenceLevels,
  measurements,
  type MeasurementType,
} from "@/lib/fit-profile/definitions";
import type { SavedMeasurement } from "@/lib/fit-profile/queries";
import {
  fromStored,
  unitLabels,
  type UnitSystem,
} from "@/lib/fit-profile/units";
import { passFocusOn } from "@/lib/focus";
import { initialFormState, type FormState } from "@/lib/form-state";
import { useFormAction } from "@/lib/use-form-action";

type MeasurementFormProps = {
  type: MeasurementType;
  units: UnitSystem;
  saved?: SavedMeasurement;
};

/** Both buttons share one state, so only the latest result is shown. */
function saveOrDelete(previous: FormState, formData: FormData) {
  return formData.get("intent") === "delete"
    ? deleteMeasurement(previous, formData)
    : saveMeasurement(previous, formData);
}

export function MeasurementForm({ type, units, saved }: MeasurementFormProps) {
  const [state, action, pending] = useFormAction(
    saveOrDelete,
    initialFormState,
  );
  const { label } = measurements[type];
  const value =
    state.values?.value ??
    (saved ? String(fromStored(saved.value, "length", units)) : "");
  const confidence = state.values?.confidence ?? saved?.confidence ?? "";

  return (
    <form action={action} noValidate className="grid max-w-2xl gap-6">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="units" value={units} />
      <div className="grid gap-6 md:grid-cols-2">
        <FormField
          id={`${type}-value`}
          name="value"
          label={`${label} (${unitLabels[units].length})`}
          inputMode="decimal"
          autoComplete="off"
          required
          defaultValue={value}
          errors={state.fieldErrors?.value}
        />
        <SelectField
          key={confidence}
          id={`${type}-confidence`}
          name="confidence"
          label="How did you measure?"
          placeholder="Choose one"
          options={confidenceLevels}
          required
          defaultValue={confidence}
          errors={state.fieldErrors?.confidence}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" pending={pending}>
          {pending ? "Saving…" : `Save ${label.toLowerCase()}`}
        </Button>
        {saved ? (
          <Button
            ref={passFocusOn}
            type="submit"
            name="intent"
            value="delete"
            variant="ghost"
            pending={pending}
          >
            Remove
          </Button>
        ) : null}
        <FormMessage state={state} />
      </div>
    </form>
  );
}

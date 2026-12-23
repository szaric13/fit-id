"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import { databaseError, getUnits } from "@/lib/fit-profile/queries";
import {
  measurementSchema,
  measurementTypeSchema,
  profileSchema,
  unitsSchema,
} from "@/lib/fit-profile/validation";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";

function textValues(formData: FormData) {
  return Object.fromEntries(
    [...formData].filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && !entry[0].startsWith("$"),
    ),
  );
}

function invalid(error: z.ZodError, formData: FormData): FormState {
  return {
    status: "error",
    fieldErrors: z.flattenError(error).fieldErrors,
    values: textValues(formData),
  };
}

function notSaved(
  action: string,
  error: { code?: string },
  formData: FormData,
): FormState {
  databaseError(action, error);
  return {
    status: "error",
    message: "Your changes were not saved. Try again in a moment.",
    values: textValues(formData),
  };
}

/**
 * Values are read in the units the form was shown in. If they were switched
 * in another tab meanwhile, saving would silently misread the numbers.
 */
async function unitsMatch(formData: FormData) {
  const units = await getUnits();
  return { units, matches: formData.get("units") === units };
}

const UNITS_CHANGED: FormState = {
  status: "error",
  message: "Your units changed in another window. Reload the page first.",
};

export async function saveUnits(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = unitsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .upsert({ user_id: user.id, units: parsed.data.units });
  if (error) return notSaved("save units", error, formData);
  refresh();
  return { status: "success" };
}

export async function saveProfile(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const { units, matches } = await unitsMatch(formData);
  if (!matches) return UNITS_CHANGED;
  const parsed = profileSchema(units).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const { displayName, height, weight, preferredFit, preferredComfort } =
    parsed.data;
  const supabase = await createClient();
  const [profile, body] = await Promise.all([
    supabase
      .from("profiles")
      .upsert({ user_id: user.id, display_name: displayName }),
    supabase.from("body_profiles").upsert({
      user_id: user.id,
      height_cm: height,
      weight_kg: weight,
      preferred_fit: preferredFit,
      preferred_comfort: preferredComfort,
    }),
  ]);
  const error = profile.error ?? body.error;
  if (error) return notSaved("save profile", error, formData);
  refresh();
  return { status: "success", message: "Profile saved." };
}

export async function saveMeasurement(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const fields = Object.fromEntries(formData);
  const target = measurementTypeSchema.safeParse(fields);
  if (!target.success) return invalid(target.error, formData);
  const { units, matches } = await unitsMatch(formData);
  if (!matches) return UNITS_CHANGED;
  const parsed = measurementSchema(target.data.type, units).safeParse(fields);
  if (!parsed.success) return invalid(parsed.error, formData);

  const supabase = await createClient();
  const { error } = await supabase.from("body_measurements").upsert(
    {
      user_id: user.id,
      measurement_type: target.data.type,
      value: parsed.data.value,
      unit: "cm",
      source: "manual",
      confidence: parsed.data.confidence,
      measured_at: new Date().toISOString(),
    },
    { onConflict: "user_id,measurement_type" },
  );
  if (error) return notSaved("save measurement", error, formData);
  refresh();
  return { status: "success", message: "Saved." };
}

export async function deleteMeasurement(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = measurementTypeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);

  const supabase = await createClient();
  const { error } = await supabase
    .from("body_measurements")
    .delete()
    .eq("user_id", user.id)
    .eq("measurement_type", parsed.data.type);
  if (error) return notSaved("delete measurement", error, formData);
  refresh();
  return { status: "success", message: "Removed." };
}

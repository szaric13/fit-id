import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/user";
import type { MeasurementType } from "@/lib/fit-profile/definitions";
import type { UnitSystem } from "@/lib/fit-profile/units";
import { createClient } from "@/lib/supabase/server";

export type SavedMeasurement = {
  value: number;
  confidence: string;
  source: string;
  measuredAt: string;
};

export type FitProfile = {
  displayName: string | null;
  units: UnitSystem;
  heightCm: number | null;
  weightKg: number | null;
  preferredFit: string | null;
  preferredComfort: string | null;
  updatedAt: string | null;
  measurements: Partial<Record<MeasurementType, SavedMeasurement>>;
};

/** Error text can quote the submitted values, so only the code is logged. */
export function databaseError(action: string, error: { code?: string }) {
  console.error(`[fit-profile] ${action} failed`, { code: error.code });
  return new Error(`Could not complete: ${action}`);
}

export const getUnits = cache(async (): Promise<UnitSystem> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("units")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw databaseError("load units", error);
  return data?.units === "imperial" ? "imperial" : "metric";
});

export const getFitProfile = cache(async (): Promise<FitProfile> => {
  const user = await requireUser();
  const supabase = await createClient();
  const [profile, body, measurements] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, units, updated_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("body_profiles")
      .select(
        "height_cm, weight_kg, preferred_fit, preferred_comfort, updated_at",
      )
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("body_measurements")
      .select("measurement_type, value, confidence, source, measured_at")
      .eq("user_id", user.id),
  ]);
  const error = profile.error ?? body.error ?? measurements.error;
  if (error) throw databaseError("load profile", error);

  const dates = [
    profile.data?.updated_at,
    body.data?.updated_at,
    ...(measurements.data ?? []).map((row) => row.measured_at),
  ].filter((date): date is string => Boolean(date));

  return {
    displayName: profile.data?.display_name ?? null,
    units: profile.data?.units === "imperial" ? "imperial" : "metric",
    heightCm: body.data?.height_cm ?? null,
    weightKg: body.data?.weight_kg ?? null,
    preferredFit: body.data?.preferred_fit ?? null,
    preferredComfort: body.data?.preferred_comfort ?? null,
    updatedAt:
      dates.sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) ?? null,
    measurements: Object.fromEntries(
      (measurements.data ?? []).map((row) => [
        row.measurement_type,
        {
          value: row.value,
          confidence: row.confidence,
          source: row.source,
          measuredAt: row.measured_at,
        },
      ]),
    ),
  };
});

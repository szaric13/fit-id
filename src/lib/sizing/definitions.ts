import type { FitOutcome } from "@/lib/sizing/recommend";

export const fitOutcomes: Record<FitOutcome, string> = {
  as_expected: "Fits well",
  too_small: "Too small",
  too_large: "Too large",
  different: "Fits differently than expected",
};

export const confidenceLabels = {
  high: "High",
  medium: "Medium",
  low: "Low",
} as const;

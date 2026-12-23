export const unitSystems = ["metric", "imperial"] as const;
export type UnitSystem = (typeof unitSystems)[number];
export type Quantity = "length" | "weight";

const CM_PER_INCH = 2.54;
const KG_PER_POUND = 0.45359237;

const imperialFactor: Record<Quantity, number> = {
  length: CM_PER_INCH,
  weight: KG_PER_POUND,
};

export const unitLabels: Record<UnitSystem, Record<Quantity, string>> = {
  metric: { length: "cm", weight: "kg" },
  imperial: { length: "in", weight: "lb" },
};

const round = (value: number, decimals: number) => {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

/** Converts a typed value to the stored unit (cm or kg), to two decimals. */
export function toStored(value: number, quantity: Quantity, units: UnitSystem) {
  return round(
    units === "imperial" ? value * imperialFactor[quantity] : value,
    2,
  );
}

/** Converts a stored value (cm or kg) for display, to one decimal. */
export function fromStored(
  value: number,
  quantity: Quantity,
  units: UnitSystem,
) {
  return round(
    units === "imperial" ? value / imperialFactor[quantity] : value,
    1,
  );
}

export function formatStored(
  value: number,
  quantity: Quantity,
  units: UnitSystem,
) {
  return `${fromStored(value, quantity, units)} ${unitLabels[units][quantity]}`;
}

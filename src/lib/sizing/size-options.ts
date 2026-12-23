import type { GarmentMeasurement } from "@/lib/catalog/definitions";
import type { SizeOption } from "@/lib/sizing/recommend";

type Variant = {
  size_label: string;
  product_measurements: { measurement_type: string; value: number }[];
};

/**
 * One entry per size, in catalog order. Colors usually repeat the same
 * measurements. Where they disagree, the value is left out, not averaged.
 */
export function toSizeOptions(variants: Variant[]): SizeOption[] {
  const sizes = new Map<string, Map<string, Set<number>>>();
  for (const { size_label: label, product_measurements: values } of variants) {
    const types = sizes.get(label) ?? new Map<string, Set<number>>();
    sizes.set(label, types);
    for (const { measurement_type: type, value } of values) {
      types.set(type, (types.get(type) ?? new Set()).add(value));
    }
  }
  return [...sizes].map(([label, types]) => ({
    label,
    measurements: Object.fromEntries(
      [...types].flatMap(([type, values]) =>
        values.size === 1 ? [[type as GarmentMeasurement, [...values][0]]] : [],
      ),
    ),
  }));
}

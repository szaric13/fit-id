import {
  garmentMeasurements,
  garmentMeasurementTypes,
} from "@/lib/catalog/definitions";
import type { Product } from "@/lib/catalog/queries";
import {
  fromStored,
  unitLabels,
  type UnitSystem,
} from "@/lib/fit-profile/units";

type SizeTableProps = {
  variants: Product["product_variants"];
  units: UnitSystem;
};

/** Garment measurements by size, with a dash where the source gave none. */
export function SizeTable({ variants, units }: SizeTableProps) {
  // Colors repeat the same sizes. A row is dropped only if it is identical.
  const rows = new Map(
    variants.map(({ size_label: size, product_measurements: values }) => {
      const byType = Object.fromEntries(
        values.map((m) => [m.measurement_type, m.value]),
      );
      const key = [size, ...garmentMeasurementTypes.map((t) => byType[t])];
      return [key.join("|"), { size, byType }];
    }),
  );
  const columns = garmentMeasurementTypes.filter((type) =>
    [...rows.values()].some(({ byType }) => type in byType),
  );

  if (columns.length === 0) {
    return (
      <p className="max-w-xl leading-relaxed text-muted-foreground">
        The source did not supply garment measurements for this product, so FIT
        ID cannot compare it with yours.
      </p>
    );
  }

  return (
    <div
      role="region"
      aria-label="Garment measurements"
      tabIndex={0}
      className="overflow-x-auto outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <table className="w-full text-left text-sm whitespace-nowrap">
        <caption className="pb-4 text-left whitespace-normal text-muted-foreground">
          The finished garment in {unitLabels[units].length}. Chest, waist,
          hips, neck and thigh are measured all the way around.
        </caption>
        <thead className="border-b">
          <tr>
            <th scope="col" className="py-3 pr-6 font-medium">
              Size
            </th>
            {columns.map((type) => (
              <th key={type} scope="col" className="py-3 pr-6 font-medium">
                {garmentMeasurements[type]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...rows].map(([key, { size, byType }]) => (
            <tr key={key} className="border-b">
              <th scope="row" className="py-3 pr-6 font-medium">
                {size}
              </th>
              {columns.map((type) => (
                <td key={type} className="py-3 pr-6">
                  {type in byType
                    ? fromStored(byType[type], "length", units)
                    : "–"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

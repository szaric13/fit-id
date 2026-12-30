import { reasonText } from "@/components/sizing/reason-text";
import { measurements } from "@/lib/fit-profile/definitions";
import {
  formatStored,
  fromStored,
  unitLabels,
  type UnitSystem,
} from "@/lib/fit-profile/units";
import { confidenceLabels } from "@/lib/sizing/definitions";
import type { LengthNote, SizingResult } from "@/lib/sizing/recommend";

const verdictLabels = {
  closer: "Closer than intended",
  intended: "As intended",
  looser: "Looser than intended",
};

function lengthText({ type, difference }: LengthNote, units: UnitSystem) {
  const amount = formatStored(Math.abs(difference), "length", units);
  const direction = difference < 0 ? "shorter" : "longer";
  return type === "inseam"
    ? `The legs are about ${amount} ${direction} than your inseam.`
    : `The sleeves reach about ${amount} ${difference < 0 ? "short of" : "past"} your wrist.`;
}

type SmartSizeResultProps = {
  result: Extract<SizingResult, { status: "recommended" }>;
  units: UnitSystem;
  outOfStock: boolean;
};

export function SmartSizeResult({
  result,
  units,
  outOfStock,
}: SmartSizeResultProps) {
  const { size, alternative, confidence, comparisons } = result;
  const notes = [
    ...(outOfStock ? [`${size} is out of stock in every color.`] : []),
    ...result.reasons.map(reasonText),
    ...result.lengthNotes.map((note) => lengthText(note, units)),
  ];

  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] items-start gap-x-10 gap-y-5">
        <div>
          <dt className="text-sm">Suggested size</dt>
          <dd className="text-title mt-1">{size}</dd>
        </div>
        <div>
          <dt className="text-sm">Confidence</dt>
          <dd className="mt-1 text-lg">{confidenceLabels[confidence]}</dd>
        </div>
        {alternative ? (
          <div className="col-span-full">
            <dt className="text-sm">Alternative</dt>
            <dd className="mt-1">
              {alternative.size}, {alternative.direction}
            </dd>
          </div>
        ) : null}
      </dl>
      {comparisons.length > 0 ? (
        <table className="mt-7 w-full text-left text-sm">
          <caption className="sr-only">
            Your measurements next to size {size}, in {unitLabels[units].length}
          </caption>
          <thead className="border-b border-foreground/20">
            <tr>
              <th scope="col" className="py-2 pr-3 font-medium">
                {unitLabels[units].length}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                You
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                Garment
              </th>
              <th scope="col" className="py-2 font-medium">
                Room
              </th>
            </tr>
          </thead>
          <tbody>
            {comparisons.map(({ type, body, garment, ease, verdict }) => (
              <tr
                key={type}
                className="border-b border-foreground/20 align-top"
              >
                <th scope="row" className="py-3 pr-3 font-medium">
                  {measurements[type].label}
                </th>
                <td className="py-3 pr-3">
                  {fromStored(body, "length", units)}
                </td>
                <td className="py-3 pr-3">
                  {fromStored(garment, "length", units)}
                </td>
                <td className="py-3">
                  {fromStored(ease, "length", units)}
                  <span className="block">{verdictLabels[verdict]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {notes.length > 0 ? (
        <ul className="mt-6 grid list-disc gap-2 pl-5 text-sm leading-relaxed">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
      <p className="mt-6 text-sm leading-relaxed">
        {comparisons.length > 0
          ? "A suggestion from measurements, not a promise of fit. Confidence says how complete the measurements are."
          : "This follows your own answer. There was nothing to compare it with."}
      </p>
    </>
  );
}

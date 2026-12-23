import { MeasurementForm } from "@/components/fit-profile/measurement-form";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  confidenceLevels,
  measurements,
  type MeasurementType,
} from "@/lib/fit-profile/definitions";
import { formatDate } from "@/lib/fit-profile/format-date";
import type { FitProfile } from "@/lib/fit-profile/queries";
import { formatStored } from "@/lib/fit-profile/units";

type MeasurementListProps = {
  types: readonly MeasurementType[];
  profile: FitProfile;
};

export function MeasurementList({ types, profile }: MeasurementListProps) {
  const { units } = profile;

  return (
    <Accordion type="single" collapsible className="border-t">
      {types.map((type) => {
        const { label, guide } = measurements[type];
        const saved = profile.measurements[type];
        return (
          <AccordionItem key={type} value={type}>
            <AccordionTrigger className="items-center gap-4 py-5 text-base">
              <span className="flex-1">{label}</span>
              <span
                className={saved ? "" : "font-normal text-muted-foreground"}
              >
                {saved
                  ? formatStored(saved.value, "length", units)
                  : "Not added"}
              </span>
            </AccordionTrigger>
            <AccordionContent className="grid gap-6 pt-1 pb-8 text-base">
              <p className="max-w-xl leading-relaxed text-muted-foreground">
                {guide}
              </p>
              {saved ? (
                <p className="text-sm text-muted-foreground">
                  {saved.source === "estimated"
                    ? "Estimated"
                    : confidenceLevels[
                        saved.confidence as keyof typeof confidenceLevels
                      ]}
                  , {formatDate(saved.measuredAt)}
                </p>
              ) : null}
              <MeasurementForm type={type} units={units} saved={saved} />
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}

import { GarmentDrawing } from "@/components/marketing/garment-drawing";
import { Reveal } from "@/components/motion/reveal";
import { Badge } from "@/components/ui/badge";

const exampleRows = [
  { label: "Suggested size", value: "M" },
  { label: "Alternative, looser", value: "L" },
  { label: "Confidence", value: "Medium" },
  { label: "Missing from the store", value: "Sleeve length" },
];

export function SmartSize() {
  return (
    <section id="smart-size" className="bg-sand">
      <div className="page-gutter section-space grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <GarmentDrawing
            garment="shirt"
            showMeasurements
            label="Technical drawing of a shirt with shoulder, chest and sleeve measurement lines"
            className="mx-auto w-full max-w-lg"
          />
        </Reveal>
        <div>
          <h2 className="text-title">
            Smart Size reads the garment, not the label.
          </h2>
          <p className="text-lead mt-6 max-w-lg text-foreground/75">
            An M in one store can be an L in the next. Smart Size compares your
            measurements with those of the specific piece, and tells you when
            the store has not supplied enough to be sure.
          </p>
          <div className="mt-10 max-w-lg bg-background p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-medium">Cotton shirt</h3>
              <Badge variant="outline">Example result</Badge>
            </div>
            <dl className="mt-5 border-t">
              {exampleRows.map(({ label, value }) => (
                <div
                  key={label}
                  className="flex justify-between gap-6 border-b py-3.5"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

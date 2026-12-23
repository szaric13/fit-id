import type { Metadata } from "next";
import { MeasurementList } from "@/components/fit-profile/measurement-list";
import { ProfileForm } from "@/components/fit-profile/profile-form";
import { UnitsForm } from "@/components/fit-profile/units-form";
import {
  coreMeasurements,
  measurementTypes,
} from "@/lib/fit-profile/definitions";
import { formatDate } from "@/lib/fit-profile/format-date";
import { getFitProfile } from "@/lib/fit-profile/queries";

export const metadata: Metadata = { title: "My Fit ID" };

const extraMeasurements = measurementTypes.filter(
  (type) => !coreMeasurements.includes(type),
);

export default async function FitIdPage() {
  const profile = await getFitProfile();
  const { units, updatedAt } = profile;
  const added = coreMeasurements.filter((type) => profile.measurements[type]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-title">My Fit ID</h1>
          <p className="mt-3 text-muted-foreground">
            {updatedAt
              ? `Last updated ${formatDate(updatedAt)}`
              : "Add what you know now. You can change it at any time."}
          </p>
        </div>
        <UnitsForm units={units} />
      </div>
      <section className="mt-10 border-t py-10">
        <h2 className="mb-6 text-xl font-medium">About you</h2>
        {/* Remounts when units change so every field shows converted values. */}
        <ProfileForm key={units} profile={profile} />
      </section>
      <section className="border-t py-10">
        <h2 className="text-xl font-medium">Measurements</h2>
        <p className="mt-3 mb-8 max-w-xl leading-relaxed text-muted-foreground">
          {added.length} of {coreMeasurements.length} main measurements added.
          Use a soft tape over light clothing, and keep it level.
        </p>
        <MeasurementList
          key={units}
          types={coreMeasurements}
          profile={profile}
        />
      </section>
      <section className="border-t py-10">
        <h2 className="text-xl font-medium">Extra measurements</h2>
        <p className="mt-3 mb-8 max-w-xl leading-relaxed text-muted-foreground">
          Optional. They help with shirts and closely cut trousers.
        </p>
        <MeasurementList
          key={units}
          types={extraMeasurements}
          profile={profile}
        />
      </section>
      <p className="border-t pt-6 text-sm leading-relaxed text-muted-foreground">
        Only you can see this page. Your measurements are used for size guidance
        and nothing else.
      </p>
    </>
  );
}

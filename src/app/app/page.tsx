import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { appSections } from "@/config/navigation";

export default function AppOverviewPage() {
  return (
    <>
      <h1 className="text-title">Overview</h1>
      <p className="text-lead mt-4 max-w-xl text-muted-foreground">
        This is the frame of the application. Each area opens as it is built.
      </p>
      <ul className="mt-12 border-t">
        {appSections.map(({ slug, label, icon: Icon, emptyDescription }) => (
          <li key={slug} className="border-b">
            <Link
              href={`/app/${slug}`}
              className="group grid grid-cols-[1.5rem_1fr_1.25rem] items-center gap-x-5 gap-y-1 py-6 lg:grid-cols-[1.5rem_12rem_1fr_1.25rem]"
            >
              <Icon className="size-5" strokeWidth={1.5} aria-hidden />
              <span className="text-lg font-medium">{label}</span>
              <span className="col-start-2 row-start-2 text-muted-foreground lg:col-start-3 lg:row-start-1">
                {emptyDescription}
              </span>
              <ArrowRight
                className="col-start-3 row-start-1 size-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none lg:col-start-4"
                strokeWidth={1.5}
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

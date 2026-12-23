import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import type { AppSection } from "@/config/navigation";

/** Empty state for an area of the app that has not been built yet. */
export function SectionPlaceholder({ section }: { section: AppSection }) {
  const { icon: Icon, label, emptyTitle, emptyDescription } = section;

  return (
    <>
      <h1 className="text-title">{label}</h1>
      <Empty className="mt-10 min-h-96 bg-muted">
        <EmptyHeader className="max-w-md">
          <EmptyMedia>
            <Icon className="size-8" strokeWidth={1.25} aria-hidden />
          </EmptyMedia>
          <EmptyTitle className="text-xl">{emptyTitle}</EmptyTitle>
          <EmptyDescription className="text-base">
            {emptyDescription}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
      <p className="mt-6 text-sm text-muted-foreground">
        This area is not available yet.
      </p>
    </>
  );
}

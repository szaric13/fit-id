import type { Metadata } from "next";
import { SectionPlaceholder } from "@/components/app-shell/section-placeholder";
import { appSectionsByKey } from "@/config/navigation";

const section = appSectionsByKey.explore;

export const metadata: Metadata = { title: section.label };

export default function ExplorePage() {
  return <SectionPlaceholder section={section} />;
}

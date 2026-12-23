import type { Metadata } from "next";
import { SectionPlaceholder } from "@/components/app-shell/section-placeholder";
import { appSectionsByKey } from "@/config/navigation";

const section = appSectionsByKey.fitId;

export const metadata: Metadata = { title: section.label };

export default function FitIdPage() {
  return <SectionPlaceholder section={section} />;
}

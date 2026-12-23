import type { Metadata } from "next";
import { SectionPlaceholder } from "@/components/app-shell/section-placeholder";
import { appSectionsByKey } from "@/config/navigation";

const section = appSectionsByKey.wardrobe;

export const metadata: Metadata = { title: section.label };

export default function WardrobePage() {
  return <SectionPlaceholder section={section} />;
}

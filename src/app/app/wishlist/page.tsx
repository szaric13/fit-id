import type { Metadata } from "next";
import { SectionPlaceholder } from "@/components/app-shell/section-placeholder";
import { appSectionsByKey } from "@/config/navigation";

const section = appSectionsByKey.wishlist;

export const metadata: Metadata = { title: section.label };

export default function WishlistPage() {
  return <SectionPlaceholder section={section} />;
}

import type { Metadata } from "next";
import { NoticePage } from "@/components/marketing/notice-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <NoticePage title="Privacy policy">
      <p>
        The full policy will be published here before accounts open. This
        version of the site has no accounts, forms or analytics.
      </p>
    </NoticePage>
  );
}

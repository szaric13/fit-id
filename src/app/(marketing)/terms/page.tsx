import type { Metadata } from "next";
import { NoticePage } from "@/components/marketing/notice-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <NoticePage title="Terms of use">
      <p>
        This is a development version. The final terms are still being written
        and will be published here before the public launch.
      </p>
    </NoticePage>
  );
}

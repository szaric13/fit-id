import type { Metadata } from "next";
import { NoticePage } from "@/components/marketing/notice-page";

export const metadata: Metadata = { title: "Create your Fit ID" };

export default function CreateFitIdPage() {
  return (
    <NoticePage
      title="Accounts are not open yet."
      action={{ href: "/app", label: "View the app preview" }}
    >
      <p>
        Sign-up is the next part of FIT ID to be built. Until then we do not
        collect your email, measurements or photos. You can look around the app
        preview instead.
      </p>
    </NoticePage>
  );
}

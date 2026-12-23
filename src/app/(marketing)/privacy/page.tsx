import type { Metadata } from "next";
import { NoticePage } from "@/components/marketing/notice-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <NoticePage title="Privacy policy">
      <p>
        This is a development version. It stores your email, a one-way hash of
        your password, your consent choices, the name, body measurements and fit
        preferences you choose to enter, the sizes suggested to you and your
        answers about fit, and uses one cookie to keep you logged in. There is
        no analytics. The full policy will be published here before the public
        launch.
      </p>
    </NoticePage>
  );
}

import type { Metadata } from "next";
import { NoticePage } from "@/components/marketing/notice-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <NoticePage title="Privacy policy">
      <p>
        This is a development version. It stores your email, a one-way hash of
        your password and your consent choices, and uses one cookie to keep you
        logged in.
      </p>
      <p>
        It also stores what you choose to enter: your name, body measurements
        and fit preferences, the products you save, the pieces in your wardrobe
        with your notes, and your answers about fit. The sizes suggested to you
        are kept until you remove them.
      </p>
      <p>
        Virtual Try-On is optional and asks for your agreement first, which
        names the company that makes the picture. Your photo is deleted after 30
        days without a new picture, and pictures after 7 days unless you keep
        them. Taking back your agreement deletes them all.
      </p>
      <p>
        There is no analytics. The full policy will be published here before the
        public launch.
      </p>
    </NoticePage>
  );
}

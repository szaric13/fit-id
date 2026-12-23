import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Privacy" };

const sections = [
  {
    heading: "Who is responsible",
    paragraphs: [
      "The name and address of the responsible person will be added here before the public launch.",
    ],
  },
  {
    heading: "What FIT ID stores",
    paragraphs: ["Only what the features need, and what you choose to enter:"],
    list: [
      "Your email and a one-way hash of your password, to log you in.",
      "Your name, height, weight, body measurements and fit preferences, to suggest sizes.",
      "Products you save, pieces in your wardrobe with your notes, suggested sizes and your answers about fit.",
      "What you agreed to, in which version and when.",
      "For AI pictures, if you agree to them: one photo of you and the pictures made from it.",
    ],
  },
  {
    heading: "The live mirror",
    paragraphs: [
      "The live mirror runs in your browser. The camera picture stays on your device, and FIT ID does not receive or save it. A picture that you take there is saved only where you save it.",
    ],
  },
  {
    heading: "AI pictures",
    paragraphs: [
      "This feature is optional and only works after you agree to it. The agreement names whoever receives your photo.",
      "Your photo is deleted after 30 days without a new picture, and pictures after 7 days unless you keep them. When you take back your agreement, all of them are deleted.",
    ],
  },
  {
    heading: "What FIT ID does not do",
    paragraphs: [
      "There is no analytics and no advertising. Your data is not sold, not shown to other users, and not used to train AI.",
    ],
  },
  {
    heading: "Who helps to run FIT ID",
    paragraphs: [
      "The database, accounts and files are at Supabase, and the application is at Render. Both run in Frankfurt, Germany. Cloudflare delivers the pages for Render.",
      "Product images can load from the store that supplied them. That store then sees your internet address, but not who you are.",
    ],
  },
  {
    heading: "Cookies and internet addresses",
    paragraphs: [
      "FIT ID uses one kind of cookie, which keeps you logged in.",
      "To stop people from guessing passwords, FIT ID counts attempts for each internet address. This is kept in memory for at most one hour.",
    ],
  },
  {
    heading: "Your choices",
    paragraphs: [
      "In Settings you can download everything that is stored about you, change your email, stop receiving news and delete your account. Deleting is immediate and includes your photos. Copies in backups disappear when the backups expire.",
      "You can also complain to the data protection authority of your country. In Serbia, this is the Commissioner for Information of Public Importance and Personal Data Protection.",
    ],
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy policy" sections={sections} />;
}

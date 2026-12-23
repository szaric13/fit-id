import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Terms" };

const sections = [
  {
    heading: "What FIT ID is",
    paragraphs: [
      "FIT ID keeps your measurements, compares them with those of clothes and helps you choose a size. It is in development, so features can change, stop working or disappear.",
    ],
  },
  {
    heading: "Your account",
    paragraphs: [
      "Use your own email, keep your password to yourself, and do not try to reach the data of other people. You can delete your account at any time.",
    ],
  },
  {
    heading: "Sizes are suggestions",
    paragraphs: [
      "A suggested size depends on how accurately you measured and on what the store published. FIT ID does not promise that a piece will fit. The store you buy from decides about returns.",
    ],
  },
  {
    heading: "Pictures are not proof",
    paragraphs: [
      "The live mirror shows drawings and generated fabrics, and AI pictures are generated. Colors, length and fit can differ from the real piece.",
      "For AI pictures you must be 18 or older and may only use photos of yourself.",
    ],
  },
  {
    heading: "Products and brands",
    paragraphs: [
      "Products marked as demo are invented and cannot be bought. FIT ID does not sell clothes. A brand that is listed as not connected has no agreement with FIT ID.",
      "Prices and stock come from the source named on the product page and can be out of date.",
    ],
  },
  {
    heading: "Still to be decided",
    paragraphs: [
      "Before the public launch, the final terms will name the operator, the applicable law, the minimum age and the rules on liability.",
    ],
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms of use" sections={sections} />;
}

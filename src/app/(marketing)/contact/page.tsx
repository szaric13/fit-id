import type { Metadata } from "next";
import { NoticePage } from "@/components/marketing/notice-page";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <NoticePage title="Contact">
      <p>A contact address will be added here before launch.</p>
    </NoticePage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";

export const metadata: Metadata = {
  robots: { index: false },
  // Email links carry a one-time token in the address, so share the origin only.
  referrer: "strict-origin",
};

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="page-gutter flex h-18 items-center border-b">
        <Link href="/" aria-label="FIT ID home page">
          <Wordmark />
        </Link>
      </header>
      <main>{children}</main>
    </>
  );
}

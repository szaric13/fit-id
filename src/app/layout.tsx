import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "FIT ID", template: "%s | FIT ID" },
  description: "Your body. Your fit. Your wardrobe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { Bodoni_Moda, Manrope } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import "./globals.css";

// latin-ext covers Serbian Latin characters (č, ć, š, ž, đ).
const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
});

const bodoni = Bodoni_Moda({
  subsets: ["latin", "latin-ext"],
  variable: "--font-bodoni",
});

export const metadata: Metadata = {
  // The legal texts are drafts. Remove this line at the public launch.
  robots: { index: false, follow: false },
  title: {
    default: "FIT ID | Your body. Your fit. Your wardrobe.",
    template: "%s | FIT ID",
  },
  description:
    "One fit profile for every store: size guidance based on your measurements, virtual try-on and a digital wardrobe. In development.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={cn(manrope.variable, bodoni.variable)}
    >
      <body>
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important;filter:none!important}`}</style>
        </noscript>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}

import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { MobileMenu } from "@/components/marketing/mobile-menu";
import { Button } from "@/components/ui/button";
import { marketingNavigation } from "@/config/navigation";

export function SiteHeader() {
  return (
    <header className="page-gutter sticky top-0 z-40 flex h-18 items-center justify-between border-b bg-background">
      <Link href="/" aria-label="FIT ID home page">
        <Wordmark />
      </Link>
      <nav aria-label="Main" className="hidden lg:block">
        <ul className="flex gap-9 text-sm">
          {marketingNavigation.map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="underline-offset-8 hover:underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="hidden items-center gap-6 lg:flex">
        <Link
          href="/login"
          className="text-sm underline-offset-8 hover:underline"
        >
          Log in
        </Link>
        <Button asChild>
          <Link href="/sign-up">Create your Fit ID</Link>
        </Button>
      </div>
      <MobileMenu />
    </header>
  );
}

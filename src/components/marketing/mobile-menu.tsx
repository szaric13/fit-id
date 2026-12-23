"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { marketingNavigation } from "@/config/navigation";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open menu"
          className="-mr-2.5 lg:hidden"
        >
          <Menu className="size-5" strokeWidth={1.5} aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-sm">
        <SheetHeader className="px-6 pt-6">
          <SheetTitle className="font-display text-2xl font-normal">
            FIT ID
          </SheetTitle>
          <SheetDescription className="sr-only">
            Site navigation
          </SheetDescription>
        </SheetHeader>
        <nav aria-label="Mobile" className="px-6">
          <ul className="border-t">
            {marketingNavigation.map(({ href, label }) => (
              <li key={href} className="border-b">
                <Link
                  href={href}
                  onClick={close}
                  className="block py-4 text-lg"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-8 w-full">
            <Link href="/sign-up" onClick={close}>
              Create your Fit ID
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="mt-3 w-full">
            <Link href="/login" onClick={close}>
              Log in
            </Link>
          </Button>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { appHome, appSections } from "@/config/navigation";

const items = [
  appHome,
  ...appSections.map(({ slug, label, icon }) => ({
    href: `/app/${slug}`,
    label,
    icon,
  })),
];

function AppMenu({ pathname }: { pathname: string | null }) {
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      {items.map(({ href, label, icon: Icon }) => {
        const isCurrent = pathname === href;
        // A product page belongs to Explore. Overview has no subpages.
        const isActive =
          isCurrent ||
          (href !== appHome.href && Boolean(pathname?.startsWith(`${href}/`)));
        return (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton
              asChild
              isActive={isActive}
              className="h-11 px-3"
            >
              <Link
                href={href}
                aria-current={isCurrent ? "page" : isActive || undefined}
                onClick={() => setOpenMobile(false)}
              >
                <Icon strokeWidth={1.5} aria-hidden />
                <span>{label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function CurrentAppMenu() {
  return <AppMenu pathname={usePathname()} />;
}

export function AppSidebar({ account }: { account: React.ReactNode }) {
  return (
    <Sidebar>
      <nav aria-label="Application" className="flex min-h-0 flex-1 flex-col">
        <SidebarHeader className="px-5 pt-6 pb-8">
          <Link href="/" aria-label="FIT ID home page" className="w-fit">
            <Wordmark />
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              {/* Until the address is known, the same menu without a mark. */}
              <Suspense fallback={<AppMenu pathname={null} />}>
                <CurrentAppMenu />
              </Suspense>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="border-t p-5 text-sm">
          {account}
        </SidebarFooter>
      </nav>
    </Sidebar>
  );
}

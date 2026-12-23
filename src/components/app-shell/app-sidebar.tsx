"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

export function AppSidebar() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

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
              <SidebarMenu>
                {items.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href;
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        className="h-11 px-3"
                      >
                        <Link
                          href={href}
                          aria-current={isActive ? "page" : undefined}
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
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-5 text-sm leading-relaxed text-muted-foreground">
          Accounts are not open yet, so nothing here is saved.
        </SidebarFooter>
      </nav>
    </Sidebar>
  );
}

import type { Metadata } from "next";
import { AppSidebar } from "@/components/app-shell/app-sidebar";
import { Badge } from "@/components/ui/badge";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

export const metadata: Metadata = {
  title: "App preview",
  robots: { index: false },
};

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 items-center justify-between border-b px-3 md:px-6">
          <SidebarTrigger className="size-11" />
          <Badge variant="secondary">Preview</Badge>
        </header>
        <div className="flex flex-1 flex-col px-5 py-10 md:px-10 md:py-14">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

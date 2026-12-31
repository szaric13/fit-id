import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountPanel } from "@/components/app-shell/account-panel";
import { AppSidebar } from "@/components/app-shell/app-sidebar";
import { LoadProblem } from "@/components/app-shell/load-problem";
import { SkipLink } from "@/components/skip-link";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthUnavailableError } from "@/lib/auth/unavailable";
import { requireUser } from "@/lib/auth/user";

export const metadata: Metadata = { robots: { index: false } };

async function SignedInOnly({ children }: { children: React.ReactNode }) {
  try {
    await requireUser();
  } catch (error) {
    // error.tsx stands inside this layout, so it cannot catch this one.
    if (error instanceof AuthUnavailableError) return <LoadProblem />;
    throw error;
  }
  return children;
}

function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-14 w-64" />
      <Skeleton className="mt-10 h-96 w-full" />
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <SidebarProvider>
      <SkipLink />
      <AppSidebar
        account={
          <Suspense fallback={<Skeleton className="h-16" />}>
            <AccountPanel />
          </Suspense>
        }
      />
      {/* min-w-0 lets wide tables scroll instead of widening the page. */}
      <SidebarInset className="min-w-0">
        <header className="flex h-16 items-center border-b px-3 md:px-6">
          <SidebarTrigger className="size-11" />
        </header>
        <div
          id="content"
          className="flex flex-1 flex-col px-5 py-10 md:px-10 md:py-14"
        >
          <Suspense fallback={<PageSkeleton />}>
            <SignedInOnly>{children}</SignedInOnly>
          </Suspense>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthPage } from "@/components/auth/auth-page";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { safeRedirectPath } from "@/lib/auth/redirect-path";
import { getCurrentUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Log in" };

async function LoginFormOrRedirect({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const next = safeRedirectPath((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return <LoginForm next={next} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthPage
      title="Log in"
      description={
        <p>
          New to FIT ID?{" "}
          <Link
            href="/sign-up"
            className="text-foreground underline underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <Suspense fallback={<Skeleton className="h-80" />}>
        <LoginFormOrRedirect searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  );
}

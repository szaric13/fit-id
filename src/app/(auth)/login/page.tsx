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
  const { next: nextParam, code, error } = await searchParams;
  const next = safeRedirectPath(nextParam);
  // Without an answer about the session, the form still says what is wrong.
  if (await getCurrentUser().catch(() => null)) redirect(next);
  // Confirmation links of Supabase's standard template end here.
  const notice = code
    ? "Your email is confirmed. Log in to continue."
    : error
      ? "This link has expired or was already used. Log in, and we can send a new one if your email is not confirmed yet."
      : null;
  return (
    <>
      {notice ? (
        <p className="mb-8 border-l-2 border-foreground pl-4 leading-relaxed">
          {notice}
        </p>
      ) : null}
      <LoginForm next={next} />
    </>
  );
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

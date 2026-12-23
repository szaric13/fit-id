import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { ConfirmEmailForm } from "@/components/auth/confirm-email-form";
import { BrokenLink, readTokenHash } from "@/components/auth/email-link";

export const metadata: Metadata = { title: "Confirm your email" };

async function ConfirmEmail({
  searchParams,
}: Pick<PageProps<"/auth/confirm">, "searchParams">) {
  const tokenHash = await readTokenHash(searchParams);
  return tokenHash ? (
    <ConfirmEmailForm tokenHash={tokenHash} />
  ) : (
    <BrokenLink href="/login" label="Go to log in" />
  );
}

export default function ConfirmEmailPage({
  searchParams,
}: PageProps<"/auth/confirm">) {
  return (
    <AuthPage
      title="Confirm your email"
      description={<p>One click and your account is ready.</p>}
    >
      <Suspense>
        <ConfirmEmail searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  );
}

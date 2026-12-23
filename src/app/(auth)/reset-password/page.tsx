import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { BrokenLink, readEmailLink } from "@/components/auth/email-link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Choose a new password" };

async function ResetPassword({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) {
  const link = await readEmailLink(searchParams);
  return link.kind === "token" || link.kind === "code" ? (
    <ResetPasswordForm link={link} />
  ) : (
    <BrokenLink
      href="/forgot-password"
      label="Request a new link"
      expired={link.kind === "expired"}
    />
  );
}

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  return (
    <AuthPage
      title="Choose a new password"
      description={<p>Saving it logs you out on your other devices.</p>}
    >
      <Suspense>
        <ResetPassword searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  );
}

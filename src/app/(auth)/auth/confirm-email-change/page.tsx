import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { ConfirmEmailChangeForm } from "@/components/auth/confirm-email-change-form";
import { BrokenLink, readEmailLink } from "@/components/auth/email-link";

export const metadata: Metadata = { title: "Confirm your new email" };

async function ConfirmChange({
  searchParams,
}: Pick<PageProps<"/auth/confirm-email-change">, "searchParams">) {
  const link = await readEmailLink(searchParams);
  return link.kind === "token" ? (
    <ConfirmEmailChangeForm tokenHash={link.tokenHash} />
  ) : (
    <BrokenLink
      href="/app/settings"
      label="Open settings"
      expired={link.kind === "expired"}
    />
  );
}

export default function ConfirmEmailChangePage({
  searchParams,
}: PageProps<"/auth/confirm-email-change">) {
  return (
    <AuthPage
      title="Confirm the change"
      description={
        <p>
          Your account moves to the new address after both links are confirmed.
        </p>
      }
    >
      <Suspense>
        <ConfirmChange searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  );
}

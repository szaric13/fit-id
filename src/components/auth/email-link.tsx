import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Reads the one-time token that an email link carries in the address. */
export async function readTokenHash(
  searchParams: Promise<Record<string, string | string[] | undefined>>,
) {
  const { token_hash: tokenHash } = await searchParams;
  return typeof tokenHash === "string" && tokenHash ? tokenHash : null;
}

export function BrokenLink({
  href,
  label,
}: {
  href: "/login" | "/forgot-password" | "/app/settings";
  label: string;
}) {
  return (
    <div className="grid justify-items-start gap-6">
      <p>This link is incomplete. Open it again from the email.</p>
      <Button asChild variant="outline">
        <Link href={href}>{label}</Link>
      </Button>
    </div>
  );
}

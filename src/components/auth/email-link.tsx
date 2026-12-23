import Link from "next/link";
import { Button } from "@/components/ui/button";

export type EmailLink =
  | { kind: "token"; tokenHash: string }
  | { kind: "code"; code: string }
  | { kind: "expired" }
  | { kind: "incomplete" };

/**
 * Reads what an email link carries. Our own templates bring a token. Links of
 * Supabase's standard templates pass through its server first, which adds a
 * code, or an error when the link was already used.
 */
export async function readEmailLink(
  searchParams: Promise<Record<string, string | string[] | undefined>>,
): Promise<EmailLink> {
  const { token_hash: tokenHash, code, error } = await searchParams;
  if (typeof tokenHash === "string" && tokenHash) {
    return { kind: "token", tokenHash };
  }
  if (typeof code === "string" && code) return { kind: "code", code };
  return { kind: error ? "expired" : "incomplete" };
}

export function BrokenLink({
  href,
  label,
  expired = false,
}: {
  href: "/login" | "/forgot-password" | "/app/settings";
  label: string;
  expired?: boolean;
}) {
  return (
    <div className="grid justify-items-start gap-6">
      <p>
        {expired
          ? "This link has expired or was already used."
          : "This link is incomplete. Open it again from the email."}
      </p>
      <Button asChild variant="outline">
        <Link href={href}>{label}</Link>
      </Button>
    </div>
  );
}

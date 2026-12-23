import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/auth/auth-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Account deleted" };

export default function AccountDeletedPage() {
  return (
    <AuthPage
      title="Your account is deleted"
      description={
        <p>
          Your profile, measurements, wardrobe and pictures are gone. You can
          create a new account at any time.
        </p>
      }
    >
      <Button asChild variant="outline">
        <Link href="/">Back to the home page</Link>
      </Button>
    </AuthPage>
  );
}

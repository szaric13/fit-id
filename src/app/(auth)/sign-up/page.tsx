import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/components/auth/auth-page";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Create your Fit ID" };

export default function SignUpPage() {
  return (
    <AuthPage
      title={"Create your Fit\u00a0ID"}
      description={
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-foreground underline underline-offset-4"
          >
            Log in
          </Link>
        </p>
      }
    >
      <SignUpForm />
    </AuthPage>
  );
}

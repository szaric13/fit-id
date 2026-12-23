import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      title="Forgot password"
      description={
        <p>Enter your email and we will send you a link to set a new one.</p>
      }
    >
      <ForgotPasswordForm />
    </AuthPage>
  );
}

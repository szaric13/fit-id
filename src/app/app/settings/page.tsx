import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { email } = await requireUser();

  return (
    <>
      <h1 className="text-title">Settings</h1>
      <section className="mt-10 border-t py-10">
        <h2 className="text-xl font-medium">Email</h2>
        <p className="mt-3 break-words text-muted-foreground">{email}</p>
      </section>
      <section className="border-t py-10">
        <h2 className="mb-6 text-xl font-medium">Password</h2>
        <ChangePasswordForm />
      </section>
      <section className="border-t py-10">
        <h2 className="text-xl font-medium">Devices</h2>
        <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
          Log out here and on every other device. Your data stays saved.
        </p>
        <form action="/auth/logout" method="post" className="mt-6">
          <input type="hidden" name="scope" value="global" />
          <Button type="submit" variant="outline">
            Log out from all devices
          </Button>
        </form>
      </section>
    </>
  );
}

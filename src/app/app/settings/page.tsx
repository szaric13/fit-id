import type { Metadata } from "next";
import { ChangeEmailForm } from "@/components/account/change-email-form";
import { DeleteAccountForm } from "@/components/account/delete-account-form";
import { MarketingForm } from "@/components/account/marketing-form";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { Button } from "@/components/ui/button";
import { hasMarketingConsent } from "@/lib/account/queries";
import { requireUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Settings" };

type SectionProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
};

function Section({ title, description, children }: SectionProps) {
  return (
    <section className="border-t py-10">
      <h2 className="text-xl font-medium">{title}</h2>
      {description ? (
        <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const { email } = await requireUser();
  const marketing = await hasMarketingConsent();

  return (
    <>
      <h1 className="text-title mb-10">Settings</h1>
      <Section title="Email">
        <p className="mb-6 break-words">{email}</p>
        <ChangeEmailForm />
      </Section>
      <Section title="Password">
        <ChangePasswordForm />
      </Section>
      <Section
        title="News from FIT ID"
        description={
          marketing
            ? "You agreed to receive news by email."
            : "You do not receive news by email."
        }
      >
        <MarketingForm granted={marketing} />
      </Section>
      <Section
        title="Your data"
        description="Download everything that FIT ID stores about you, as a JSON file."
      >
        <Button asChild variant="outline">
          {/* A plain link, because this is a file and not a page. */}
          <a href="/app/settings/export" download>
            Download my data
          </a>
        </Button>
      </Section>
      <Section
        title="Devices"
        description="Log out here and on every other device. Your data stays saved."
      >
        <form action="/auth/logout" method="post">
          <input type="hidden" name="scope" value="global" />
          <Button type="submit" variant="outline">
            Log out from all devices
          </Button>
        </form>
      </Section>
      <Section
        title="Delete account"
        description="This deletes your profile, measurements, wardrobe, wishlist, history and pictures at once. It cannot be undone, so download your data first if you want to keep it."
      >
        <DeleteAccountForm />
      </Section>
    </>
  );
}

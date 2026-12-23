import Link from "next/link";
import { Button } from "@/components/ui/button";

type NoticePageProps = {
  title: string;
  children: React.ReactNode;
  action?: { href: "/" | "/app"; label: string };
};

/** Honest placeholder for a page whose real content does not exist yet. */
export function NoticePage({
  title,
  children,
  action = { href: "/", label: "Back to the home page" },
}: NoticePageProps) {
  return (
    <section className="page-gutter section-space min-h-[60svh]">
      <h1 className="text-title max-w-2xl">{title}</h1>
      <div className="text-lead mt-6 max-w-xl text-muted-foreground">
        {children}
      </div>
      <Button asChild size="lg" variant="outline" className="mt-10">
        <Link href={action.href}>{action.label}</Link>
      </Button>
    </section>
  );
}

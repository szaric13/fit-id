import Link from "next/link";
import { Button } from "@/components/ui/button";

type NoticePageProps = {
  title: string;
  children: React.ReactNode;
};

/** Honest placeholder for a page whose real content does not exist yet. */
export function NoticePage({ title, children }: NoticePageProps) {
  return (
    <section className="page-gutter section-space min-h-[60svh]">
      <h1 className="text-title max-w-2xl">{title}</h1>
      <div className="text-lead mt-6 max-w-xl text-muted-foreground">
        {children}
      </div>
      <Button asChild size="lg" variant="outline" className="mt-10">
        <Link href="/">Back to the home page</Link>
      </Button>
    </section>
  );
}

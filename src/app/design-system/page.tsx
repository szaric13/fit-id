import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
};

const colors = [
  { name: "White", token: "background", className: "bg-background" },
  { name: "Ivory", token: "muted", className: "bg-muted" },
  { name: "Sand", token: "sand", className: "bg-sand" },
  { name: "Stone", token: "stone", className: "bg-stone" },
  { name: "Graphite", token: "graphite", className: "bg-graphite" },
  { name: "Black", token: "foreground", className: "bg-foreground" },
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-8 border-t py-14 lg:grid-cols-[14rem_1fr]">
      <h2 className="text-lg font-medium">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <main className="page-gutter py-14">
      <Wordmark />
      <h1 className="text-title mt-10 mb-14">Design system</h1>
      <Section title="Color">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
          {colors.map(({ name, token, className }) => (
            <li key={token}>
              <div className={`aspect-4/3 border ${className}`} />
              <p className="mt-3 font-medium">{name}</p>
              <p className="text-sm text-muted-foreground">{token}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Typography">
        <div className="space-y-10">
          <p className="text-display">Your fit.</p>
          <p className="text-title">A wardrobe that remembers</p>
          <p className="text-lead max-w-xl">
            Lead text introduces a section in Manrope. Čuvaj ono što ti
            pristaje, šđžćč.
          </p>
          <p className="max-w-xl leading-relaxed text-muted-foreground">
            Body text carries descriptions, forms and product data.
          </p>
        </div>
      </Section>
      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg">
            Primary <ArrowRight data-icon="inline-end" aria-hidden />
          </Button>
          <Button>Default</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>
      <Section title="Status">
        <div className="flex flex-wrap gap-3">
          <Badge>Active</Badge>
          <Badge variant="secondary">Preview</Badge>
          <Badge variant="outline">Example</Badge>
          <Badge variant="destructive">Error</Badge>
        </div>
      </Section>
      <Section title="Loading">
        <div className="max-w-56" aria-hidden>
          <Skeleton className="aspect-3/4" />
          <Skeleton className="mt-4 h-4 w-2/3" />
        </div>
      </Section>
      <Section title="Measuring tape">
        <div className="tape-edge text-foreground/45" aria-hidden />
      </Section>
    </main>
  );
}

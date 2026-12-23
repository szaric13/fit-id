import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

type EmptyStateProps = {
  title: string;
  description: string;
  link: { href: string; label: string };
};

export function EmptyState({ title, description, link }: EmptyStateProps) {
  return (
    <Empty className="mt-10 border py-16">
      <EmptyHeader>
        <EmptyTitle className="text-lg">{title}</EmptyTitle>
        <EmptyDescription className="text-base">{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link href={link.href}>{link.label}</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

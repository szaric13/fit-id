import Link from "next/link";
import { PrivatePicture } from "@/components/try-on/private-picture";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format-date";
import type { TryOnSession } from "@/lib/try-on/queries";

const withoutPicture: Record<string, string> = {
  processing: "Being made",
  succeeded: "Picture deleted",
  failed: "Not made",
};

export function SessionCard({ session }: { session: TryOnSession }) {
  return (
    <article className="relative">
      {session.picture ? (
        <PrivatePicture src={session.picture} alt="" />
      ) : (
        <div className="flex aspect-[2/3] items-center justify-center bg-sand p-4 text-center">
          {withoutPicture[session.status]}
        </div>
      )}
      {session.provider === "demo" ? (
        <Badge className="absolute top-3 left-3">Demo</Badge>
      ) : null}
      <div className="mt-4 grid gap-1 text-sm">
        <h3 className="text-base leading-snug font-medium">
          {/* The link covers the whole card. */}
          <Link
            href={`/app/try-on/${session.id}`}
            className="outline-none after:absolute after:inset-0 hover:underline focus-visible:after:ring-3 focus-visible:after:ring-ring"
          >
            {session.product_name}
          </Link>
        </h3>
        <p className="text-muted-foreground">
          {formatDate(session.created_at)}
          {session.kept ? ", kept" : ""}
        </p>
      </div>
    </article>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmForm } from "@/components/forms/confirm-form";
import { KeepForm } from "@/components/try-on/keep-form";
import { PrivatePicture } from "@/components/try-on/private-picture";
import { ProgressCheck } from "@/components/try-on/progress-check";
import { StartForm } from "@/components/try-on/start-form";
import { Badge } from "@/components/ui/badge";
import { getProduct } from "@/lib/catalog/queries";
import { formatDate } from "@/lib/format-date";
import { getSuggestedSizes } from "@/lib/sizing/queries";
import { deleteTryOn } from "@/lib/try-on/actions";
import { getTryOnProvider } from "@/lib/try-on/config";
import {
  RESULT_DAYS,
  tryOnErrors,
  type TryOnError,
} from "@/lib/try-on/definitions";
import { getSession } from "@/lib/try-on/queries";

export const metadata: Metadata = { title: "Try-On picture" };

const DAY = 24 * 60 * 60 * 1000;

export default async function TryOnPicturePage({
  params,
}: PageProps<"/app/try-on/[sessionId]">) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);
  if (!session) notFound();

  const product = session.product_id
    ? await getProduct(session.product_id)
    : null;
  const size = product
    ? (await getSuggestedSizes([product])).get(product.id)
    : undefined;
  const deletedOn = new Date(
    Date.parse(session.created_at) + RESULT_DAYS * DAY,
  ).toISOString();
  const isDemo = session.provider === "demo";
  const provider = getTryOnProvider();

  return (
    <>
      <Link
        href="/app/try-on"
        className="mb-8 w-fit py-2 text-sm underline underline-offset-4"
      >
        Back to Try-On
      </Link>
      <h1 className="text-title">{session.product_name}</h1>
      <p className="mt-3 text-muted-foreground">
        {session.brand_name}
        {session.is_demo ? ", demo product" : ""}
        {product ? (
          <>
            {" "}
            <Link
              href={`/app/explore/${product.id}`}
              className="underline underline-offset-4"
            >
              View product
            </Link>
          </>
        ) : null}
      </p>
      {/* Announces the end of the waiting to screen readers. */}
      <div role="status" className="mt-10 text-lg">
        {session.status === "processing" ? (
          <>
            <p>
              Your picture is being made.{" "}
              {provider?.id === session.provider ? provider.duration : null}
            </p>
            <p className="mt-2 text-base text-muted-foreground">
              Keep this page open. A finished picture waits for an hour.
            </p>
          </>
        ) : null}
        {session.status === "succeeded" ? (
          <p>
            {session.picture
              ? "Your picture is ready."
              : "This picture was deleted."}
          </p>
        ) : null}
        {session.status === "failed" ? (
          <p>
            {tryOnErrors[session.error_code as TryOnError] ??
              tryOnErrors.provider_unavailable}
          </p>
        ) : null}
      </div>
      {session.status === "processing" ? (
        <ProgressCheck sessionId={session.id} />
      ) : null}
      {session.picture ? (
        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="max-w-lg">
            <PrivatePicture
              src={session.picture}
              alt={
                isDemo
                  ? "A drawing that stands in for the try-on picture"
                  : `AI picture of you wearing ${session.product_name}`
              }
            />
          </div>
          <div className="grid content-start gap-6">
            <Badge>{isDemo ? "Demo, no AI used" : "AI simulation"}</Badge>
            <p className="max-w-md leading-relaxed">
              {isDemo
                ? "This is a drawing, not a photo. A real service would show you wearing the piece here."
                : "This is a generated picture, not a photo. Colors, length and fit can differ from the real piece, so do not choose a size from it."}
            </p>
            {product ? (
              <p>
                {size ? (
                  <>
                    Smart Size suggests{" "}
                    <strong className="font-medium">{size}</strong>.
                  </>
                ) : (
                  "Smart Size has no suggestion for this product yet."
                )}
              </p>
            ) : null}
            {session.kept ? (
              <p>You keep this picture until you delete it.</p>
            ) : (
              <>
                <p>
                  It is deleted automatically on {formatDate(deletedOn)}, unless
                  you keep it.
                </p>
                <KeepForm sessionId={session.id} />
              </>
            )}
          </div>
        </div>
      ) : null}
      <div className="mt-10 flex flex-wrap items-start gap-3">
        {session.status === "failed" && product ? (
          <StartForm productId={product.id} label="Try again" />
        ) : null}
        <ConfirmForm
          action={deleteTryOn}
          fields={{ sessionId: session.id }}
          label="Delete"
          question="Delete this picture? This cannot be undone."
          confirmLabel="Delete picture"
        />
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ProductImage } from "@/components/catalog/product-image";
import { ConfirmForm } from "@/components/forms/confirm-form";
import { PageLinks } from "@/components/page-links";
import { ConsentForm } from "@/components/try-on/consent-form";
import { PhotoForm } from "@/components/try-on/photo-form";
import { PrivatePicture } from "@/components/try-on/private-picture";
import { SessionCard } from "@/components/try-on/session-card";
import { StartForm } from "@/components/try-on/start-form";
import { Button } from "@/components/ui/button";
import { parsePage } from "@/lib/pagination";
import { deletePhoto, withdrawTryOnConsent } from "@/lib/try-on/actions";
import { getTryOnProvider } from "@/lib/try-on/config";
import { PHOTO_DAYS, RESULT_DAYS } from "@/lib/try-on/definitions";
import {
  getPhotoLink,
  getSessions,
  getTryOnProducts,
  hasTryOnConsent,
  SESSIONS_PAGE_SIZE,
} from "@/lib/try-on/queries";

export const metadata: Metadata = { title: "Try-On" };

const photoTips = [
  "Stand upright and face the camera, with your arms slightly away from your body.",
  "Show your whole outfit, from the head to at least the knees.",
  "Use even light and a plain background, with nobody else in the photo.",
  "Wear something close-fitting. Loose clothes can show through.",
];

function LiveMirrorLink() {
  return (
    <section className="mt-10 mb-10 bg-sand p-6 sm:p-8">
      <h2 className="text-xl font-medium">Live mirror</h2>
      <p className="mt-3 mb-6 max-w-xl leading-relaxed">
        See clothes move with you in front of your camera. It runs on your
        device, so nobody receives the picture.
      </p>
      <Button asChild>
        <Link href="/app/try-on/live">Open the live mirror</Link>
      </Button>
    </section>
  );
}

export default async function TryOnPage({
  searchParams,
}: PageProps<"/app/try-on">) {
  const provider = getTryOnProvider();
  if (!provider) {
    return (
      <>
        <h1 className="text-title">Try-On</h1>
        <LiveMirrorLink />
        <section className="border-t pt-10">
          <h2 className="text-xl font-medium">AI pictures</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
            A picture of you wearing a product, made by AI. This is not
            available on this site yet.
          </p>
        </section>
      </>
    );
  }

  const isDemo = provider.id === "demo";
  const demoNote = isDemo ? (
    <p className="mt-6 max-w-2xl border-l-2 border-foreground pl-4 leading-relaxed">
      This is a demo. It does not use AI, sends your photo nowhere and always
      shows the same drawing.
    </p>
  ) : null;

  if (!(await hasTryOnConsent(provider))) {
    return (
      <>
        <h1 className="text-title">Try-On</h1>
        <LiveMirrorLink />
        <h2 className="text-xl font-medium">AI pictures</h2>
        <p className="text-lead mt-4 max-w-2xl text-muted-foreground">
          AI makes a picture of you wearing a product. It shows how the piece
          could look, not whether it fits.
        </p>
        {demoNote}
        <h2 className="mt-12 border-t pt-10 text-xl font-medium">
          What happens to your photo
        </h2>
        <ul className="mt-5 mb-10 grid max-w-2xl list-disc gap-2.5 pl-5 leading-relaxed">
          <li>Other users cannot see your photo or your pictures.</li>
          {provider.handling.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>FIT ID does not use them to train AI.</li>
          <li>
            Your photo is deleted after {PHOTO_DAYS} days without a new picture.
          </li>
          <li>
            Pictures are deleted after {RESULT_DAYS} days, unless you keep them.
          </li>
          <li>
            You can delete everything at any time, and take your agreement back.
          </li>
        </ul>
        <ConsentForm consent={provider.consent} />
      </>
    );
  }

  const { product: productId, page: pageParam } = await searchParams;
  const page = parsePage(pageParam);
  const [photo, products, { sessions, total }] = await Promise.all([
    getPhotoLink(),
    getTryOnProducts(),
    getSessions(page),
  ]);
  const chosen = products.find(({ id }) => id === productId);

  return (
    <>
      <h1 className="text-title">Try-On</h1>
      <LiveMirrorLink />
      <h2 className="text-xl font-medium">AI pictures</h2>
      {demoNote}
      <div className="mt-10 grid gap-12 border-t pt-10 lg:grid-cols-2 lg:gap-16">
        <section>
          <h2 className="mb-6 text-xl font-medium">1. Your photo</h2>
          {photo ? (
            <div className="mb-8 max-w-60">
              <PrivatePicture src={photo} alt="Your uploaded photo" />
            </div>
          ) : (
            <ul className="mb-8 grid list-disc gap-2 pl-5 leading-relaxed text-muted-foreground">
              {photoTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          )}
          <PhotoForm replaces={photo !== null} />
          {photo ? (
            <div className="mt-4">
              <ConfirmForm
                action={deletePhoto}
                label="Delete photo"
                question="Delete your photo? The pictures you made stay."
                confirmLabel="Delete photo"
              />
            </div>
          ) : null}
        </section>
        <section>
          <h2 className="mb-6 text-xl font-medium">2. A product</h2>
          {chosen ? (
            <div className="mb-8 grid gap-5">
              <div className="max-w-60">
                <ProductImage
                  category={chosen.category}
                  image={{
                    url: chosen.product_images[0].image_url,
                    alt: chosen.product_images[0].alt,
                  }}
                />
              </div>
              <p>
                <span className="font-medium">{chosen.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {chosen.brands.name}
                  {chosen.brands.is_demo ? ", demo product" : ""}
                </span>
              </p>
              <StartForm
                productId={chosen.id}
                label="Make the picture"
                disabled={!photo}
              />
              {photo ? null : <p>Add your photo first.</p>}
            </div>
          ) : null}
          {products.length > 0 ? (
            <>
              <p className="mb-3 text-muted-foreground">
                {chosen ? "Or choose another one:" : "Choose what to try on:"}
              </p>
              <ul className="border-t">
                {products
                  .filter(({ id }) => id !== chosen?.id)
                  .map(({ id, name, brands: brand }) => (
                    <li key={id} className="border-b">
                      <Link
                        href={`/app/try-on?product=${id}`}
                        scroll={false}
                        className="flex justify-between gap-4 py-3.5 hover:underline"
                      >
                        <span>{name}</span>
                        <span className="text-right text-sm text-muted-foreground">
                          {brand.name}
                        </span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </>
          ) : (
            <p className="max-w-md leading-relaxed text-muted-foreground">
              No product can be tried on yet. A source has to allow this for
              each image, and none has so far.
            </p>
          )}
        </section>
      </div>
      {sessions.length > 0 ? (
        <section className="mt-14 border-t pt-10">
          <h2 className="mb-6 text-xl font-medium">Your pictures</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
            {sessions.map((session) => (
              <li key={session.id}>
                <SessionCard session={session} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <PageLinks
        page={page}
        lastPage={Math.ceil(total / SESSIONS_PAGE_SIZE)}
        hrefFor={(target) => `/app/try-on?page=${target}`}
      />
      <div className="mt-14 border-t pt-8">
        <ConfirmForm
          action={withdrawTryOnConsent}
          label="Take back my agreement"
          question="Take back your agreement? Your photo and all pictures are deleted, also the ones you kept."
          confirmLabel="Delete everything"
        />
      </div>
    </>
  );
}

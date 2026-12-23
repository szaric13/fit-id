import { EditorialImage } from "@/components/marketing/editorial-image";
import { Reveal } from "@/components/motion/reveal";
import { images } from "@/content/images";

export function VirtualTryOn() {
  return (
    <section
      id="virtual-try-on"
      className="grid bg-graphite text-graphite-foreground lg:grid-cols-12"
    >
      <div className="page-gutter section-space flex flex-col justify-center lg:col-span-5">
        <h2 className="text-title">See the piece on you before you order.</h2>
        <p className="text-lead mt-6 max-w-md text-graphite-foreground/80">
          Choose a photo of yourself and a product, and Virtual Try-On will
          create a picture of you wearing it. Your photos stay private, and you
          decide what to keep or delete.
        </p>
        <p className="mt-10 max-w-md border-t border-graphite-foreground/25 pt-5 leading-relaxed text-graphite-foreground/80">
          Planned for a later release. A try-on image is a visual simulation,
          not a guarantee of fit.
        </p>
      </div>
      <Reveal className="lg:col-span-7">
        <EditorialImage
          image={images.tryOn}
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="aspect-4/5 h-full w-full border-graphite-foreground/20 bg-graphite max-lg:border-t lg:aspect-auto lg:border-l lg:min-h-[46rem]"
        />
      </Reveal>
    </section>
  );
}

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
          Stand in front of your camera, and the live mirror draws clothes that
          move with you. It runs on your own device, so nobody else receives the
          picture.
        </p>
        <p className="mt-10 max-w-md border-t border-graphite-foreground/25 pt-5 leading-relaxed text-graphite-foreground/80">
          AI pictures from a photo are planned for later. The mirror gives an
          idea of width and length, not a guarantee of fit.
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

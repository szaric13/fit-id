import Link from "next/link";
import { EditorialImage } from "@/components/marketing/editorial-image";
import { Button } from "@/components/ui/button";
import { images } from "@/content/images";

export function Hero() {
  return (
    <section className="grid lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-12">
      <EditorialImage
        image={images.hero}
        preload
        showMeasurements
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="aspect-4/5 max-h-[62svh] w-full lg:order-2 lg:col-span-6 lg:aspect-auto lg:max-h-none"
      />
      <div className="page-gutter flex flex-col justify-end py-10 lg:col-span-6 lg:py-16">
        <h1 className="text-display">
          <span className="block">Your body.</span>
          <span className="block">Your fit.</span>
          <span className="block">Your wardrobe.</span>
        </h1>
        <p className="text-lead mt-8 max-w-md text-muted-foreground">
          Measure yourself once. FIT ID compares your measurements with the
          garment itself, so you can choose a size with fewer guesses.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/create-fit-id">Create your Fit ID</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="#how-it-works">Explore how it works</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

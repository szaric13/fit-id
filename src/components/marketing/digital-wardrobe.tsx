import { EditorialImage } from "@/components/marketing/editorial-image";
import { Reveal } from "@/components/motion/reveal";
import { images } from "@/content/images";

const examplePieces = [
  {
    image: images.wardrobeCoat,
    name: "Coat",
    note: "Size M, fits as expected",
  },
  { image: images.wardrobeShirt, name: "Shirt", note: "Size L, slightly long" },
  {
    image: images.wardrobeTrousers,
    name: "Trousers",
    note: "Size 32, true to size",
  },
  { image: images.wardrobeShoes, name: "Shoes", note: "Size 43, runs narrow" },
];

export function DigitalWardrobe() {
  return (
    <section id="wardrobe" className="page-gutter section-space">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-20">
        <h2 className="text-title">A wardrobe that remembers what fits.</h2>
        <p className="text-lead max-w-lg text-muted-foreground">
          Keep the pieces you own in one place with the size you bought and how
          it turned out. Next time, you start from what already works.
        </p>
      </div>
      <ul className="mt-14 grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 lg:gap-x-5">
        {examplePieces.map(({ image, name, note }, index) => (
          <li key={name}>
            <Reveal delay={index * 0.08}>
              <EditorialImage
                image={image}
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="aspect-3/4"
              />
              <h3 className="mt-4 font-medium">{name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{note}</p>
            </Reveal>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-sm text-muted-foreground">
        Example items for illustration.
      </p>
    </section>
  );
}

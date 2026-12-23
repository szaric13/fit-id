import Image from "next/image";
import {
  GarmentDrawing,
  type Garment,
} from "@/components/marketing/garment-drawing";
import type { wardrobeCategories } from "@/lib/wardrobe/definitions";

type DrawnCategory = keyof typeof wardrobeCategories;

const drawingFor: Record<DrawnCategory, Garment> = {
  outerwear: "coat",
  knitwear: "jumper",
  shirts: "shirt",
  tshirts: "tshirt",
  dresses: "dress",
  trousers: "trousers",
  shoes: "shoes",
  other: "hanger",
};

type ProductImageProps = {
  category: string;
  image: { url: string; alt: string } | null;
};

/** The supplied photograph, or a drawing of the category when there is none. */
export function ProductImage({ category, image }: ProductImageProps) {
  return (
    <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-sand">
      {image ? (
        // Loaded straight from the store, without telling it who is looking.
        <Image
          src={image.url}
          alt={image.alt}
          fill
          unoptimized
          referrerPolicy="no-referrer"
          className="object-cover"
        />
      ) : (
        <GarmentDrawing
          garment={drawingFor[category as DrawnCategory]}
          className="h-3/4 w-3/4 text-graphite"
        />
      )}
    </div>
  );
}

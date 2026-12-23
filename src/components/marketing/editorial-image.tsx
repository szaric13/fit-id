import Image from "next/image";
import { GarmentDrawing } from "@/components/marketing/garment-drawing";
import type { EditorialImageEntry } from "@/content/images";
import { cn } from "@/lib/utils";

type EditorialImageProps = {
  image: EditorialImageEntry;
  /** Rendered width hint so the browser downloads the right file. */
  sizes: string;
  className?: string;
  preload?: boolean;
  showMeasurements?: boolean;
};

export function EditorialImage({
  image: { photo, drawing },
  sizes,
  className,
  preload = false,
  showMeasurements = false,
}: EditorialImageProps) {
  return (
    <div className={cn("relative overflow-hidden bg-sand", className)}>
      {photo ? (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          preload={preload}
          placeholder="blur"
          className="object-cover"
        />
      ) : (
        <GarmentDrawing
          garment={drawing}
          showMeasurements={showMeasurements}
          className="absolute inset-0 size-full p-[10%]"
        />
      )}
    </div>
  );
}

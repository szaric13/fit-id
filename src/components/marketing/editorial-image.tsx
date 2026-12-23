import Image from "next/image";
import type { EditorialImageEntry } from "@/content/images";
import { cn } from "@/lib/utils";

type EditorialImageProps = {
  image: EditorialImageEntry;
  /** Rendered width hint so the browser downloads the right file. */
  sizes: string;
  className?: string;
  imageClassName?: string;
  preload?: boolean;
};

export function EditorialImage({
  image,
  sizes,
  className,
  imageClassName,
  preload = false,
}: EditorialImageProps) {
  return (
    <div className={cn("relative overflow-hidden bg-sand", className)}>
      {image.src ? (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={sizes}
          preload={preload}
          placeholder="blur"
          className={cn("object-cover", imageClassName)}
        />
      ) : null}
    </div>
  );
}

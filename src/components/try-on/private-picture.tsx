import Image from "next/image";

type PrivatePictureProps = { src: string; alt: string };

/** Loaded straight from the private link, so the server keeps no copy. */
export function PrivatePicture({ src, alt }: PrivatePictureProps) {
  return (
    <div className="relative aspect-[2/3] overflow-hidden bg-sand">
      <Image src={src} alt={alt} fill unoptimized className="object-contain" />
    </div>
  );
}

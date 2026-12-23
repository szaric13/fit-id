import type { GarmentKind, TryOnError } from "@/lib/try-on/definitions";

export type TryOnInput = {
  /** The visitor's photo as JPEG, without any metadata. */
  person: Buffer;
  garmentUrl: string;
  kind: GarmentKind;
};

export type TryOnProgress =
  | { state: "processing" }
  | { state: "succeeded"; image: Buffer }
  | { state: "failed"; error: TryOnError };

/** What FIT ID needs from any service that makes try-on pictures. */
export type TryOnProvider = {
  id: string;
  /** What the visitor agrees to. Has to name who receives the photo. */
  consent: string;
  /** What this provider does with the photo, shown above the agreement. */
  handling: string[];
  /** How long a picture usually takes, shown while the visitor waits. */
  duration: string;
  /** Minutes after which an unfinished picture counts as failed. */
  giveUpAfter: number;
  /** Protects job numbers that are kept in the database. */
  secret: string;
  /** Hands over the images and returns the job number. Throws on failure. */
  submit(input: TryOnInput): Promise<string>;
  check(job: string): Promise<TryOnProgress>;
};

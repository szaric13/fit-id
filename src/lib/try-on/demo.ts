import sharp from "sharp";
import type { TryOnProvider } from "@/lib/try-on/provider";

const DURATION = 2_500;

const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="864" height="1296">
  <rect width="864" height="1296" fill="#efe9e0"/>
  <g fill="none" stroke="#242220" stroke-width="4">
    <circle cx="432" cy="270" r="84"/>
    <path d="M398 350 V392 C300 410 262 450 250 540 L214 800 M466 350 V392 C564 410 602 450 614 540 L650 800"/>
    <path d="M322 500 V1160 M542 500 V1160 M432 780 V1160 M322 1160 H420 M542 1160 H444"/>
    <path d="M60 60 H804 V1236 H60 Z" stroke-dasharray="16 16"/>
  </g>
</svg>`;

/**
 * Stands in for a real service during development. It sends nothing anywhere,
 * ignores both images and always returns the same drawing.
 */
export const demoProvider: TryOnProvider = {
  id: "demo",
  consent:
    "I agree that FIT ID stores my photo for this demo. It is not sent to anyone.",
  handling: [],
  duration: "This takes a few seconds.",
  giveUpAfter: 15,
  secret: "demo",
  submit: async () => `demo-${Date.now()}`,
  check: async (job) =>
    Date.now() - Number(job.replace("demo-", "")) < DURATION
      ? { state: "processing" }
      : {
          state: "succeeded",
          image: await sharp(Buffer.from(drawing)).jpeg().toBuffer(),
        },
};

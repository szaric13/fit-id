import { z } from "zod";
import type { TryOnError } from "@/lib/try-on/definitions";
import type { TryOnProvider } from "@/lib/try-on/provider";

const REQUEST_TIMEOUT = 20_000;

const runSchema = z.object({
  id: z.string().min(1).max(200),
  error: z.unknown().nullish(),
});

const statusSchema = z.object({
  status: z.string(),
  error: z.object({ name: z.string() }).nullish(),
  output: z.array(z.string()).nullish(),
});

/** Names from the official FASHN SDK. Anything else counts as an outage. */
const errorNames: Record<string, TryOnError> = {
  PoseError: "photo_unclear",
  ImageLoadError: "garment_unreadable",
  ContentModerationError: "content_refused",
  ThirdPartyError: "content_refused",
};

type FashnOptions = { apiKey: string; baseUrl?: string };

/** https://docs.fashn.ai: Virtual Try-On v1.6, 1 credit per finished image. */
export function createFashnProvider({
  apiKey,
  baseUrl = "https://api.fashn.ai",
}: FashnOptions): TryOnProvider {
  const request = (path: string, init?: RequestInit) =>
    fetch(`${baseUrl}/v1/${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });

  return {
    id: "fashn",
    consent:
      "I agree that my photo is sent to FASHN LTD (United Kingdom) and the companies it uses, which can be in the USA or Asia, to make the picture.",
    handling: [
      "FASHN says that it keeps the finished picture for up to an hour and does not train AI on your photo.",
      "FASHN keeps a record that a picture was made. FIT ID cannot delete that record for you.",
    ],
    duration: "This usually takes under a minute.",
    giveUpAfter: 15,
    secret: apiKey,

    async submit({ person, garmentUrl, kind }) {
      const response = await request("run", {
        method: "POST",
        body: JSON.stringify({
          model_name: "tryon-v1.6",
          inputs: {
            model_image: `data:image/jpeg;base64,${person.toString("base64")}`,
            garment_image: garmentUrl,
            category: kind,
            mode: "balanced",
            moderation_level: "conservative",
            num_samples: 1,
            output_format: "jpeg",
            // The result is then never placed on a public address.
            return_base64: true,
          },
        }),
      });
      if (!response.ok) throw new Error(`FASHN answered ${response.status}`);
      const { id, error } = runSchema.parse(await response.json());
      if (error) throw new Error("FASHN did not accept the request");
      return id;
    },

    async check(job) {
      const response = await request(`status/${encodeURIComponent(job)}`);
      if (response.status === 404) {
        return { state: "failed", error: "timed_out" };
      }
      if (!response.ok) throw new Error(`FASHN answered ${response.status}`);
      const { status, error, output } = statusSchema.parse(
        await response.json(),
      );

      if (status === "completed") {
        // data:image/jpeg;base64,<the image>
        const data = output?.[0]?.split(";base64,")[1];
        if (!data) throw new Error("FASHN returned no image");
        return { state: "succeeded", image: Buffer.from(data, "base64") };
      }
      if (["starting", "in_queue", "processing"].includes(status)) {
        return { state: "processing" };
      }
      return {
        state: "failed",
        error:
          status === "time_out"
            ? "timed_out"
            : (errorNames[error?.name ?? ""] ?? "provider_unavailable"),
      };
    },
  };
}

/**
 * The free service in services/try-on. It runs the open FASHN model on one's
 * own computer and answers in the same format, so only the texts differ.
 */
export function createLocalProvider({
  apiKey,
  baseUrl,
}: Required<FashnOptions>): TryOnProvider {
  return {
    ...createFashnProvider({ apiKey, baseUrl }),
    id: "local",
    consent:
      "I agree that FIT ID processes my photo with AI on its own computer to make the picture. No other company receives it.",
    handling: [],
    duration:
      "On a computer without a suitable graphics card this can take half an hour or more.",
    giveUpAfter: 180,
  };
}

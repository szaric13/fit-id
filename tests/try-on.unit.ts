import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { tryOnImage } from "../src/lib/try-on/definitions";
import {
  createFashnProvider,
  createLocalProvider,
} from "../src/lib/try-on/fashn";
import { preparePhoto } from "../src/lib/try-on/images";
import { openJob, sealJob } from "../src/lib/try-on/job-seal";

const picture = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#996633" } });

const asFile = (data: Buffer, name = "me.jpg") =>
  new File([new Uint8Array(data)], name, { type: "image/jpeg" });

test("a photo loses its location and is turned upright", async () => {
  const original = await picture(1500, 1000)
    .withExif({
      IFD0: { Make: "Phone", Orientation: "6" },
      IFD3: { GPSLatitude: "44/1 48/1 0/1", GPSLatitudeRef: "N" },
    })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  expect((await sharp(original).metadata()).exif).toBeTruthy();

  const photo = await preparePhoto(asFile(original));
  if (!photo.ok) throw new Error(photo.message);
  const result = await sharp(photo.image).metadata();
  expect(result).toMatchObject({ format: "jpeg", width: 1000, height: 1500 });
  expect(result.exif).toBeUndefined();
  expect(result.orientation).toBeUndefined();
});

test("a large photo is made smaller", async () => {
  const photo = await preparePhoto(
    asFile(await picture(3000, 4000).png().toBuffer()),
  );
  if (!photo.ok) throw new Error(photo.message);
  const { width, height } = await sharp(photo.image).metadata();
  expect([width, height]).toEqual([1200, 1600]);
});

test("unusable photos are refused with a reason", async () => {
  const messageFor = async (file: File | string | null) => {
    const photo = await preparePhoto(file);
    return photo.ok ? "accepted" : photo.message;
  };
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"/>';
  expect(await messageFor(null)).toBe("Choose a photo.");
  expect(await messageFor("text")).toBe("Choose a photo.");
  // The name and type claim to be a photo, the content does not.
  expect(await messageFor(asFile(Buffer.from("hello")))).toContain("JPG, PNG");
  expect(await messageFor(asFile(Buffer.from(svg)))).toContain("JPG, PNG");
  const cut = (await picture(900, 1200).jpeg().toBuffer()).subarray(0, 400);
  expect(await messageFor(asFile(cut))).toContain("JPG, PNG");
  const wide = await picture(1200, 900).jpeg().toBuffer();
  expect(await messageFor(asFile(wide))).toContain("upright");
  const small = await picture(300, 500).jpeg().toBuffer();
  expect(await messageFor(asFile(small))).toContain("larger");
  const heavy = Buffer.alloc(8 * 1024 * 1024 + 1);
  expect(await messageFor(asFile(heavy))).toContain("8 MB");
});

test("a job number only opens for its own session", () => {
  const sealed = sealJob("session-1", "job.1", "secret");
  expect(openJob("session-1", sealed, "secret")).toBe("job.1");
  expect(openJob("session-2", sealed, "secret")).toBeNull();
  expect(openJob("session-1", sealed, "other")).toBeNull();
  expect(openJob("session-1", sealed.replace("job.1", "job.2"), "secret")).toBe(
    null,
  );
  for (const forged of ["", "job.1", ".job.1"]) {
    expect(openJob("session-1", forged, "secret")).toBeNull();
  }
});

test("only images with permission in a covered category are used", () => {
  const image = { image_url: "https://a.com/a.jpg", allows_try_on: true };
  const closed = { ...image, allows_try_on: false };
  const find = (category: string, product_images: (typeof image)[]) =>
    tryOnImage({ category, product_images });
  expect(find("shirts", [closed, image])).toBe(image);
  expect(find("shirts", [closed])).toBeUndefined();
  expect(find("shoes", [image])).toBeUndefined();
});

type Answer = { status?: number; body: unknown };

/** Plays the part of the FASHN service on this machine. */
async function withFashn(
  answer: Answer,
  run: (
    provider: ReturnType<typeof createFashnProvider>,
    requests: {
      path?: string;
      headers: IncomingMessage["headers"];
      body: string;
    }[],
  ) => Promise<void>,
) {
  const requests: Parameters<typeof run>[1] = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    requests.push({ path: request.url, headers: request.headers, body });
    response.writeHead(answer.status ?? 200, {
      "Content-Type": "application/json",
    });
    response.end(JSON.stringify(answer.body));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await run(
      createFashnProvider({
        apiKey: "test-key",
        baseUrl: `http://127.0.0.1:${port}`,
      }),
      requests,
    );
  } finally {
    server.close();
  }
}

const input = {
  person: Buffer.from("person"),
  garmentUrl: "https://a.com/a.jpg",
  kind: "tops" as const,
};

test("sends FASHN one private request", async () => {
  await withFashn(
    { body: { id: "abc-1", error: null } },
    async (fashn, sent) => {
      expect(await fashn.submit(input)).toBe("abc-1");
      expect(sent).toHaveLength(1);
      expect(sent[0].path).toBe("/v1/run");
      expect(sent[0].headers.authorization).toBe("Bearer test-key");
      expect(JSON.parse(sent[0].body)).toMatchObject({
        model_name: "tryon-v1.6",
        inputs: {
          model_image: `data:image/jpeg;base64,${input.person.toString("base64")}`,
          garment_image: input.garmentUrl,
          category: "tops",
          num_samples: 1,
          return_base64: true,
        },
      });
    },
  );
});

test("reports a request that FASHN did not accept", async () => {
  for (const answer of [
    { status: 401, body: {} },
    { status: 429, body: {} },
    { body: { id: "abc", error: "No credits" } },
    { body: {} },
  ]) {
    await withFashn(answer, async (fashn) => {
      await expect(fashn.submit(input)).rejects.toThrow();
    });
  }
});

test("understands every FASHN status", async () => {
  const image = Buffer.from("result").toString("base64");
  const failed = (name: string) => ({
    status: "failed",
    error: { name, message: "details" },
  });
  for (const [body, expected] of [
    [{ status: "starting" }, { state: "processing" }],
    [{ status: "in_queue" }, { state: "processing" }],
    [{ status: "processing" }, { state: "processing" }],
    [
      { status: "completed", output: [`data:image/jpeg;base64,${image}`] },
      { state: "succeeded", image: Buffer.from("result") },
    ],
    [failed("PoseError"), { state: "failed", error: "photo_unclear" }],
    [
      failed("ImageLoadError"),
      { state: "failed", error: "garment_unreadable" },
    ],
    [
      failed("ContentModerationError"),
      { state: "failed", error: "content_refused" },
    ],
    [
      failed("SomethingNew"),
      { state: "failed", error: "provider_unavailable" },
    ],
    [{ status: "time_out" }, { state: "failed", error: "timed_out" }],
  ]) {
    await withFashn({ body }, async (fashn, sent) => {
      expect(await fashn.check("abc-1")).toEqual(expected);
      expect(sent[0].path).toBe("/v1/status/abc-1");
    });
  }
  await withFashn({ status: 404, body: {} }, async (fashn) => {
    expect(await fashn.check("gone")).toEqual({
      state: "failed",
      error: "timed_out",
    });
  });
  // An outage is not a result: the caller asks again later.
  await withFashn({ status: 503, body: {} }, async (fashn) => {
    await expect(fashn.check("abc-1")).rejects.toThrow();
  });
});

test("the free local service names no other company", () => {
  const local = createLocalProvider({ apiKey: "k", baseUrl: "http://x" });
  const paid = createFashnProvider({ apiKey: "k" });
  expect(local.id).not.toBe(paid.id);
  expect(local.consent).toContain("No other company receives it");
  expect(paid.consent).toContain("FASHN LTD");
  expect(local.giveUpAfter).toBeGreaterThan(paid.giveUpAfter);
});

import "server-only";
import { demoProvider } from "@/lib/try-on/demo";
import { createFashnProvider, createLocalProvider } from "@/lib/try-on/fashn";
import type { TryOnProvider } from "@/lib/try-on/provider";

/** Null while no service is chosen. The app then asks for no photos at all. */
export function getTryOnProvider(): TryOnProvider | null {
  const { TRY_ON_PROVIDER: name, FASHN_API_KEY: apiKey } = process.env;
  if (name === "demo") return demoProvider;
  if (name === "local") {
    return createLocalProvider({
      apiKey: process.env.TRY_ON_LOCAL_KEY || "local",
      baseUrl: process.env.TRY_ON_LOCAL_URL || "http://127.0.0.1:8787",
    });
  }
  if (name === "fashn" && apiKey) return createFashnProvider({ apiKey });
  if (name) {
    console.error("[try-on] switched off: unknown provider or missing key");
  }
  return null;
}

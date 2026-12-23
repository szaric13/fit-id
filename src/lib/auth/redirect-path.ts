const DEFAULT_PATH = "/app";

/** Accepts only paths inside the app, so a link cannot send users elsewhere. */
export function safeRedirectPath(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_PATH;
  try {
    const base = "http://internal.invalid";
    const url = new URL(value, base);
    const isAppPath =
      url.pathname === "/app" || url.pathname.startsWith("/app/");
    return url.origin === base && isAppPath
      ? url.pathname + url.search
      : DEFAULT_PATH;
  } catch {
    return DEFAULT_PATH;
  }
}

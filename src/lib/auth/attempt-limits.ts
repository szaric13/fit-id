import "server-only";
import { headers } from "next/headers";
import { createAttemptCounter } from "@/lib/auth/attempt-counter";

const MINUTE = 60_000;

/**
 * How many attempts one visitor, and one address, may use. The address limit
 * is higher, so that a single visitor cannot lock someone else out.
 */
const limits = {
  login: {
    visitor: { limit: 20, windowMs: 15 * MINUTE },
    subject: { limit: 60, windowMs: 15 * MINUTE },
  },
  signUp: {
    visitor: { limit: 10, windowMs: 60 * MINUTE },
    subject: { limit: 5, windowMs: 60 * MINUTE },
  },
  email: {
    visitor: { limit: 10, windowMs: 60 * MINUTE },
    subject: { limit: 5, windowMs: 60 * MINUTE },
  },
  password: {
    visitor: { limit: 20, windowMs: 15 * MINUTE },
    subject: { limit: 10, windowMs: 15 * MINUTE },
  },
};

/**
 * Kept in memory, which is enough while the app runs as one server. With more
 * servers, this has to move to a shared store. It lives on `globalThis`,
 * because parts of the build can load this file separately.
 */
const store = globalThis as {
  fitIdAttempts?: ReturnType<typeof createAttemptCounter>;
};
const counter = (store.fitIdAttempts ??= createAttemptCounter());

/**
 * Counts one attempt. Returns null when there were too many, otherwise a
 * function that takes the attempt back after a success.
 */
export async function takeAttempt(
  action: keyof typeof limits,
  subject: string,
) {
  // Cloudflare, in front of Render, always overwrites this header. The more
  // common X-Forwarded-For can be made up by the visitor.
  const visitor = (await headers()).get("cf-connecting-ip");
  const rules = limits[action];
  return counter.use([
    ...(visitor
      ? [{ key: `${action}:visitor:${visitor}`, ...rules.visitor }]
      : []),
    {
      key: `${action}:subject:${subject.trim().toLowerCase()}`,
      ...rules.subject,
    },
  ]);
}

export const TOO_MANY_ATTEMPTS =
  "Too many attempts. Wait 15 minutes and try again.";

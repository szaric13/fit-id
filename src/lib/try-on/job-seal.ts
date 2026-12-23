import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Users may change their own session rows, so a job number from the database
 * is not proof that we started that job. Without the seal, someone could enter
 * another person's job number and receive that person's picture.
 */
const signature = (session: string, job: string, secret: string) =>
  createHmac("sha256", secret).update(`${session}:${job}`).digest("hex");

export function sealJob(session: string, job: string, secret: string) {
  return `${signature(session, job, secret)}.${job}`;
}

/** Returns null when the value was not sealed for this session. */
export function openJob(session: string, sealed: string, secret: string) {
  const separator = sealed.indexOf(".");
  const job = sealed.slice(separator + 1);
  const given = Buffer.from(sealed.slice(0, Math.max(separator, 0)));
  const expected = Buffer.from(signature(session, job, secret));
  return given.length === expected.length && timingSafeEqual(given, expected)
    ? job
    : null;
}

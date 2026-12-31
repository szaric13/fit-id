/**
 * How long Supabase may take, in milliseconds. Saving gets more time, because
 * signing up also sends an email, and giving up early would leave the visitor
 * unsure whether it worked.
 */
const LIMITS = { read: 6_000, write: 20_000 };

/**
 * A `fetch` that gives up. A server that accepts a request and never answers
 * would otherwise keep the page loading without an end.
 */
export function createTimeLimitedFetch(limits = LIMITS): typeof fetch {
  return async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    // Photos take as long as the connection of the visitor needs.
    if (url.includes("/storage/v1/")) return fetch(input, init);

    const isRead = /^(GET|HEAD)$/i.test(init?.method ?? "GET");
    const limit = AbortSignal.timeout(isRead ? limits.read : limits.write);
    const signal = init?.signal ? AbortSignal.any([init.signal, limit]) : limit;
    try {
      return await fetch(input, { ...init, signal });
    } catch (error) {
      if (!limit.aborted) throw error;
      // Under this name the Supabase client reports it instead of repeating
      // the request, which would multiply the wait.
      throw new DOMException("Supabase did not answer in time.", "AbortError");
    }
  };
}

export const timeLimitedFetch = createTimeLimitedFetch();

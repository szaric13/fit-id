type Rule = { key: string; limit: number; windowMs: number };
type Entry = { used: number; resetAt: number };

/** Counts attempts per key and forgets them when their time is over. */
export function createAttemptCounter({
  now = Date.now,
  maxKeys = 50_000,
} = {}) {
  const entries = new Map<string, Entry>();

  function read(key: string) {
    const entry = entries.get(key);
    return entry && entry.resetAt > now() ? entry : undefined;
  }

  function makeRoom() {
    if (entries.size < maxKeys) return;
    for (const [key, { resetAt }] of entries) {
      if (resetAt <= now()) entries.delete(key);
    }
    // Under a flood of new keys the oldest go first, so memory stays bounded.
    for (const key of entries.keys()) {
      if (entries.size < maxKeys) break;
      entries.delete(key);
    }
  }

  return {
    /**
     * Counts one attempt under every rule, or under none when one is used up.
     * It counts before the outcome is known, so parallel guesses do not slip
     * through. The returned function takes the attempt back.
     */
    use(rules: Rule[]): (() => void) | null {
      if (rules.some(({ key, limit }) => (read(key)?.used ?? 0) >= limit)) {
        return null;
      }
      const counted = rules.map(({ key, windowMs }) => {
        const entry = read(key) ?? { used: 0, resetAt: now() + windowMs };
        entry.used += 1;
        makeRoom();
        entries.set(key, entry);
        return entry;
      });
      return () => counted.forEach((entry) => (entry.used -= 1));
    },
    size: () => entries.size,
  };
}

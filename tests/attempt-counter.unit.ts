import { expect, test } from "@playwright/test";
import { createAttemptCounter } from "../src/lib/auth/attempt-counter";

const MINUTE = 60_000;

function setUp(options = {}) {
  let time = 0;
  const counter = createAttemptCounter({ now: () => time, ...options });
  const guess = (visitor: string, account: string) =>
    counter.use([
      { key: `v:${visitor}`, limit: 3, windowMs: 15 * MINUTE },
      { key: `a:${account}`, limit: 5, windowMs: 15 * MINUTE },
    ]);
  return {
    counter,
    guess,
    wait: (minutes: number) => (time += minutes * MINUTE),
  };
}

test("a visitor is stopped after too many attempts, for a while", () => {
  const { guess, wait } = setUp();
  for (let i = 0; i < 3; i++) expect(guess("x", `account-${i}`)).not.toBeNull();
  expect(guess("x", "another")).toBeNull();
  expect(guess("y", "another")).not.toBeNull();
  wait(14);
  expect(guess("x", "another")).toBeNull();
  wait(1);
  expect(guess("x", "another")).not.toBeNull();
});

test("one account is protected from many visitors", () => {
  const { guess } = setUp();
  for (let i = 0; i < 5; i++) expect(guess(`v${i}`, "mine")).not.toBeNull();
  expect(guess("v9", "mine")).toBeNull();
  // The refused attempt did not use up anything of that visitor.
  for (let i = 0; i < 3; i++) expect(guess("v9", `b${i}`)).not.toBeNull();
});

test("a success does not count against the visitor", () => {
  const { guess } = setUp();
  for (let i = 0; i < 20; i++) guess("x", "mine")?.();
  expect(guess("x", "mine")).not.toBeNull();
});

test("memory stays bounded during a flood", () => {
  const { counter, guess } = setUp({ maxKeys: 100 });
  for (let i = 0; i < 1000; i++) guess(`v${i}`, `a${i}`);
  expect(counter.size()).toBeLessThanOrEqual(100);
});

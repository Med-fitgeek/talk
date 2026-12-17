import { expect, test } from "vitest";

import { Transcript } from "./transcription.ts";

test("rejects negative or fractional word times", () => {
  const base = { text: "bonjour", durationMs: 800, language: "fr" };
  expect(
    Transcript.safeParse({ ...base, words: [{ word: "bonjour", startMs: 0, endMs: 640 }] }).success,
  ).toBe(true);
  expect(
    Transcript.safeParse({ ...base, words: [{ word: "bonjour", startMs: -1, endMs: 640 }] })
      .success,
  ).toBe(false);
  expect(
    Transcript.safeParse({ ...base, words: [{ word: "bonjour", startMs: 0.5, endMs: 640 }] })
      .success,
  ).toBe(false);
});

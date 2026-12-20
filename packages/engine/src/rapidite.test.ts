import { describe, expect, test } from "vitest";

import { rapiditeScore } from "./rapidite.ts";

// specs/docs/rubrics/repartie.md, criterion 2, with a 20 s chrono: 25 % = 5 s, 60 % = 12 s.
describe("rapiditeScore", () => {
  test("under 25 % of the chrono scores 3", () => {
    expect(rapiditeScore({ answered: true, latencyMs: 4999, timeLimitSeconds: 20 })).toBe(3);
  });

  test("from 25 % to 60 % of the chrono scores 2", () => {
    expect(rapiditeScore({ answered: true, latencyMs: 5000, timeLimitSeconds: 20 })).toBe(2);
    expect(rapiditeScore({ answered: true, latencyMs: 12_000, timeLimitSeconds: 20 })).toBe(2);
  });

  test("over 60 % of the chrono scores 1", () => {
    expect(rapiditeScore({ answered: true, latencyMs: 12_001, timeLimitSeconds: 20 })).toBe(1);
  });

  test("time running out without an answer scores 0", () => {
    expect(rapiditeScore({ answered: false, latencyMs: null, timeLimitSeconds: 20 })).toBe(0);
  });

  test("an answer whose latency could not be measured has no score", () => {
    expect(rapiditeScore({ answered: true, latencyMs: null, timeLimitSeconds: 15 })).toBeNull();
  });

  test("thresholds follow the chrono: 15 s puts 25 % at 3.75 s", () => {
    expect(rapiditeScore({ answered: true, latencyMs: 3700, timeLimitSeconds: 15 })).toBe(3);
    expect(rapiditeScore({ answered: true, latencyMs: 3800, timeLimitSeconds: 15 })).toBe(2);
  });
});

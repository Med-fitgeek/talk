import { describe, expect, test } from "vitest";

import { currentStreak } from "./streak.ts";

const at = (iso: string) => new Date(iso);

describe("currentStreak (F-53)", () => {
  const now = at("2026-12-23T10:00:00Z");

  test("counts the days in a row with an answer, today included", () => {
    const answers = [
      at("2026-12-23T08:00:00Z"),
      at("2026-12-23T09:00:00Z"),
      at("2026-12-22T08:00:00Z"),
      at("2026-12-21T08:00:00Z"),
      at("2026-12-19T08:00:00Z"),
    ];
    expect(currentStreak(answers, now)).toBe(3);
  });

  test("still runs through yesterday while nothing is done today", () => {
    expect(currentStreak([at("2026-12-22T08:00:00Z")], now)).toBe(1);
  });

  test("is over after a day without an answer", () => {
    expect(currentStreak([at("2026-12-21T08:00:00Z")], now)).toBe(0);
    expect(currentStreak([], now)).toBe(0);
  });

  test("goes by the day in Paris, across the change of clocks", () => {
    // 23:30 UTC on the 27th is already the 28th in Paris; the clocks move on 28 March.
    const answers = [at("2027-03-27T23:30:00Z"), at("2027-03-26T23:30:00Z")];
    expect(currentStreak(answers, at("2027-03-28T10:00:00Z"))).toBe(2);
  });
});

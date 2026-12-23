import { describe, expect, test } from "vitest";

import { currentStreak, currentWeek } from "./streak.ts";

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

describe("currentWeek (F-53)", () => {
  // A Wednesday.
  const now = at("2026-12-23T10:00:00Z");

  test("lists Monday to Sunday of the current week, with today", () => {
    const week = currentWeek([], now);
    expect(week.map((d) => d.day)).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);
    expect(week.map((d) => d.today)).toEqual([false, false, true, false, false, false, false]);
  });

  test("marks the days that count for the streak, and no day of another week", () => {
    const answers = [
      at("2026-12-20T10:00:00Z"),
      at("2026-12-21T10:00:00Z"),
      at("2026-12-23T08:00:00Z"),
      at("2026-12-23T09:00:00Z"),
    ];
    expect(currentWeek(answers, now).map((d) => d.counted)).toEqual([
      true,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  test("goes by the day in Paris, at the turn of the week and across the change of clocks", () => {
    // 23:30 UTC on Sunday 27 December is Monday the 28th in Paris.
    const monday = currentWeek([at("2026-12-27T23:30:00Z")], at("2026-12-27T23:30:00Z"));
    expect(monday[0]).toEqual({ day: "2026-12-28", counted: true, today: true });
    // The clocks move on Sunday 28 March 2027; 22:30 UTC that day is already Monday.
    const spring = currentWeek([], at("2027-03-28T10:00:00Z"));
    expect(spring[6]).toEqual({ day: "2027-03-28", counted: false, today: true });
    expect(currentWeek([], at("2027-03-28T22:30:00Z"))[0]?.day).toBe("2027-03-29");
  });
});

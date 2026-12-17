import { expect, test } from "vitest";

import { nextOccurrence } from "./schedule.ts";

test("later today in Paris winter time (UTC+1)", () => {
  expect(nextOccurrence(new Date("2026-12-17T06:00:00Z"), "08:30").toISOString()).toBe(
    "2026-12-17T07:30:00.000Z",
  );
});

test("tomorrow once today's time has passed, including the exact minute", () => {
  expect(nextOccurrence(new Date("2026-12-17T07:30:00Z"), "08:30").toISOString()).toBe(
    "2026-12-18T07:30:00.000Z",
  );
});

test("summer time (UTC+2)", () => {
  expect(nextOccurrence(new Date("2026-07-01T00:00:00Z"), "08:30").toISOString()).toBe(
    "2026-07-01T06:30:00.000Z",
  );
});

test("across the spring change: the day after keeps 08:30 local", () => {
  // 2027-03-28: Paris moves from UTC+1 to UTC+2.
  expect(nextOccurrence(new Date("2027-03-27T08:00:00Z"), "08:30").toISOString()).toBe(
    "2027-03-28T06:30:00.000Z",
  );
});

test("across the autumn change", () => {
  // 2027-10-31: Paris moves from UTC+2 to UTC+1.
  expect(nextOccurrence(new Date("2027-10-30T07:00:00Z"), "08:30").toISOString()).toBe(
    "2027-10-31T07:30:00.000Z",
  );
});

test("a time skipped by the spring change fires an hour later", () => {
  // 02:30 does not exist on 2027-03-28 in Paris.
  expect(nextOccurrence(new Date("2027-03-27T23:00:00Z"), "02:30").toISOString()).toBe(
    "2027-03-28T01:30:00.000Z",
  );
});

test("midnight just after a late evening", () => {
  expect(nextOccurrence(new Date("2026-12-17T22:59:00Z"), "00:00").toISOString()).toBe(
    "2026-12-17T23:00:00.000Z",
  );
});

import { describe, expect, test } from "vitest";

import { type CounterStore, Ledger, limitsFromEnv, parisDate } from "./ledger.ts";

function memoryStore(): CounterStore {
  const map = new Map<string, number>();
  return {
    get: (key) => Promise.resolve(map.get(key)),
    put: (key, value) => {
      map.set(key, value);
      return Promise.resolve();
    },
  };
}

const limits = { dailyClaudeCalls: 2, monthlyBudgetMicroUsd: 1_000_000, dailyAudioMs: 60_000 };

function ledgerAt(iso: string, store = memoryStore()) {
  return { ledger: new Ledger(store, limits, () => new Date(iso)), store };
}

describe("daily Claude quota", () => {
  test("refuses the call after the limit, until the next Paris day", async () => {
    const { ledger, store } = ledgerAt("2026-12-17T10:00:00Z");
    expect(await ledger.reserveClaudeCall()).toEqual({ ok: true });
    expect(await ledger.reserveClaudeCall()).toEqual({ ok: true });
    expect(await ledger.reserveClaudeCall()).toEqual({
      ok: false,
      error: "daily_quota_exceeded",
      resetsOn: "2026-12-18",
    });
    // 23:30 UTC on the 17th is already the 18th in Paris.
    const nextDay = new Ledger(store, limits, () => new Date("2026-12-17T23:30:00Z"));
    expect(await nextDay.reserveClaudeCall()).toEqual({ ok: true });
  });
});

describe("monthly cap", () => {
  test("refuses every call once the month's spend reaches the cap", async () => {
    const { ledger, store } = ledgerAt("2026-12-31T10:00:00Z");
    await ledger.recordClaudeCost(999_999);
    expect(await ledger.reserveClaudeCall()).toEqual({ ok: true });
    await ledger.recordClaudeCost(1);
    expect(await ledger.reserveClaudeCall()).toEqual({
      ok: false,
      error: "monthly_budget_exceeded",
      resetsOn: "2027-01-01",
    });
    const january = new Ledger(store, limits, () => new Date("2027-01-01T08:00:00Z"));
    expect(await january.reserveClaudeCall()).toEqual({ ok: true });
  });
});

describe("daily audio quota", () => {
  test("refuses transcription once the day's audio reaches the limit", async () => {
    const { ledger } = ledgerAt("2026-12-17T10:00:00Z");
    expect(await ledger.reserveTranscription()).toEqual({ ok: true });
    await ledger.recordTranscription(60_000);
    expect(await ledger.reserveTranscription()).toMatchObject({
      ok: false,
      error: "daily_audio_quota_exceeded",
    });
  });
});

test("reports the budget", async () => {
  const { ledger } = ledgerAt("2026-12-17T10:00:00Z");
  await ledger.reserveClaudeCall();
  await ledger.recordClaudeCost(250_000);
  await ledger.recordTranscription(90_000);
  expect(await ledger.budget()).toEqual({
    month: "2026-12",
    spentUsd: 0.25,
    capUsd: 1,
    day: "2026-12-17",
    claudeCalls: 1,
    claudeCallsLimit: 2,
    audioMinutes: 1.5,
    audioMinutesLimit: 1,
  });
});

test("parses limits and rejects missing ones", () => {
  expect(
    limitsFromEnv({
      DAILY_CLAUDE_CALLS: "100",
      MONTHLY_BUDGET_USD: "10",
      DAILY_AUDIO_MINUTES: "60",
    }),
  ).toEqual({ dailyClaudeCalls: 100, monthlyBudgetMicroUsd: 10_000_000, dailyAudioMs: 3_600_000 });
  expect(() => limitsFromEnv({})).toThrow();
  expect(parisDate(new Date("2026-06-30T22:30:00Z"))).toBe("2026-07-01");
});

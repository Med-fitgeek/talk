import type { Budget, QuotaRefusal } from "@talk/shared";

// Daily quota and monthly cap (NF-02, NF-03). Days and months follow Europe/Paris.

export interface Limits {
  dailyClaudeCalls: number;
  monthlyBudgetMicroUsd: number;
  dailyAudioMs: number;
}

export interface CounterStore {
  get(key: string): Promise<number | undefined>;
  put(key: string, value: number): Promise<void>;
}

export type Reservation = { ok: true } | ({ ok: false } & QuotaRefusal);

/** What the routes need; the Durable Object implements it over a Ledger. */
export interface UsageGate {
  reserveClaudeCall(): Promise<Reservation>;
  recordClaudeCost(microUsd: number): Promise<void>;
  reserveTranscription(): Promise<Reservation>;
  recordTranscription(audioMs: number): Promise<void>;
  budget(): Promise<Budget>;
}

export class Ledger implements UsageGate {
  constructor(
    private readonly store: CounterStore,
    private readonly limits: Limits,
    private readonly now: () => Date = () => new Date(),
  ) {}

  // The monthly cap is checked before the call; the cost is added after it, so the month
  // can end at most one call above the cap.
  async reserveClaudeCall(): Promise<Reservation> {
    const { day, month } = this.period();
    if ((await this.read(`spend:${month}`)) >= this.limits.monthlyBudgetMicroUsd) {
      return { ok: false, error: "monthly_budget_exceeded", resetsOn: firstDayOfNextMonth(month) };
    }
    const calls = await this.read(`claude:${day}`);
    if (calls >= this.limits.dailyClaudeCalls) {
      return { ok: false, error: "daily_quota_exceeded", resetsOn: nextDay(day) };
    }
    await this.store.put(`claude:${day}`, calls + 1);
    return { ok: true };
  }

  async recordClaudeCost(microUsd: number): Promise<void> {
    const key = `spend:${this.period().month}`;
    await this.store.put(key, (await this.read(key)) + Math.max(0, Math.ceil(microUsd)));
  }

  async reserveTranscription(): Promise<Reservation> {
    const { day } = this.period();
    if ((await this.read(`audio:${day}`)) >= this.limits.dailyAudioMs) {
      return { ok: false, error: "daily_audio_quota_exceeded", resetsOn: nextDay(day) };
    }
    return { ok: true };
  }

  async recordTranscription(audioMs: number): Promise<void> {
    const key = `audio:${this.period().day}`;
    await this.store.put(key, (await this.read(key)) + Math.max(0, Math.round(audioMs)));
  }

  async budget(): Promise<Budget> {
    const { day, month } = this.period();
    return {
      month,
      spentUsd: (await this.read(`spend:${month}`)) / 1e6,
      capUsd: this.limits.monthlyBudgetMicroUsd / 1e6,
      day,
      claudeCalls: await this.read(`claude:${day}`),
      claudeCallsLimit: this.limits.dailyClaudeCalls,
      audioMinutes: (await this.read(`audio:${day}`)) / 60_000,
      audioMinutesLimit: this.limits.dailyAudioMs / 60_000,
    };
  }

  private async read(key: string): Promise<number> {
    return (await this.store.get(key)) ?? 0;
  }

  private period(): { day: string; month: string } {
    const day = parisDate(this.now());
    return { day, month: day.slice(0, 7) };
  }
}

const parisFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** YYYY-MM-DD in Europe/Paris. */
export function parisDate(date: Date): string {
  return parisFormatter.format(date);
}

function nextDay(day: string): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function firstDayOfNextMonth(month: string): string {
  const date = new Date(`${month}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString().slice(0, 10);
}

export function limitsFromEnv(env: {
  DAILY_CLAUDE_CALLS?: string;
  MONTHLY_BUDGET_USD?: string;
  DAILY_AUDIO_MINUTES?: string;
}): Limits {
  return {
    dailyClaudeCalls: positive(env.DAILY_CLAUDE_CALLS, "DAILY_CLAUDE_CALLS"),
    monthlyBudgetMicroUsd: Math.round(positive(env.MONTHLY_BUDGET_USD, "MONTHLY_BUDGET_USD") * 1e6),
    dailyAudioMs: Math.round(positive(env.DAILY_AUDIO_MINUTES, "DAILY_AUDIO_MINUTES") * 60_000),
  };
}

function positive(value: string | undefined, name: string): number {
  const parsed = Number(value);
  if (!value || !Number.isFinite(parsed) || parsed <= 0) throw new Error(`Invalid ${name}`);
  return parsed;
}

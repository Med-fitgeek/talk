import type { PushPayload, PushSubscriptionJson } from "@talk/shared";

import { nextOccurrence } from "./schedule.ts";

export type SendResult = "sent" | "gone" | "failed";

export interface PushSender {
  send(subscription: PushSubscriptionJson, payload: PushPayload): Promise<SendResult>;
}

export interface ReminderState {
  subscription: PushSubscriptionJson | null;
  /** Daily time "HH:mm" in Europe/Paris, or null when only a test is pending. */
  time: string | null;
  nextDailyAt: number | null;
  testAt: number | null;
}

export const EMPTY_STATE: ReminderState = {
  subscription: null,
  time: null,
  nextDailyAt: null,
  testAt: null,
};

/** What the routes need; one Durable Object per push subscription implements it. */
export interface ReminderGate {
  setDaily(subscription: PushSubscriptionJson, time: string): Promise<{ nextAt: number }>;
  scheduleTest(subscription: PushSubscriptionJson): Promise<{ nextAt: number }>;
  clear(): Promise<void>;
}

export const TEST_DELAY_MS = 60_000;

// Pure transitions; the Durable Object stores the state and sets its alarm to nextAlarm().
export function setDaily(
  state: ReminderState,
  subscription: PushSubscriptionJson,
  time: string,
  now: Date,
): ReminderState {
  return { ...state, subscription, time, nextDailyAt: nextOccurrence(now, time).getTime() };
}

export function scheduleTest(
  state: ReminderState,
  subscription: PushSubscriptionJson,
  now: Date,
): ReminderState {
  return { ...state, subscription, testAt: now.getTime() + TEST_DELAY_MS };
}

export function nextAlarm(state: ReminderState): number | null {
  const times = [state.nextDailyAt, state.testAt].filter((t): t is number => t !== null);
  return times.length > 0 ? Math.min(...times) : null;
}

/** Sends what is due, then returns the next state. A gone subscription clears everything. */
export async function runDue(
  state: ReminderState,
  now: Date,
  sender: PushSender,
): Promise<ReminderState> {
  const { subscription } = state;
  if (!subscription) return EMPTY_STATE;
  let next = state;
  const due: PushPayload["kind"][] = [];
  if (state.testAt !== null && state.testAt <= now.getTime()) {
    due.push("test");
    next = { ...next, testAt: null };
  }
  if (state.nextDailyAt !== null && state.time !== null && state.nextDailyAt <= now.getTime()) {
    due.push("daily");
    next = { ...next, nextDailyAt: nextOccurrence(now, state.time).getTime() };
  }
  // One notification is enough when the test and the daily reminder fall together.
  const kind = due.includes("daily") ? "daily" : due[0];
  if (kind && (await sender.send(subscription, { kind })) === "gone") return EMPTY_STATE;
  return next;
}

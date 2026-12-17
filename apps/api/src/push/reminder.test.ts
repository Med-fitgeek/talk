import type { PushPayload, PushSubscriptionJson } from "@talk/shared";
import { describe, expect, test, vi } from "vitest";

import {
  EMPTY_STATE,
  type PushSender,
  nextAlarm,
  runDue,
  scheduleTest,
  setDaily,
  type SendResult,
} from "./reminder.ts";

const subscription: PushSubscriptionJson = {
  endpoint: "https://push.example.test/abc",
  keys: { p256dh: "p", auth: "a" },
};

function sender(result: SendResult = "sent") {
  const send = vi.fn<(s: PushSubscriptionJson, p: PushPayload) => Promise<SendResult>>(() =>
    Promise.resolve(result),
  );
  return { send } satisfies PushSender;
}

const at = (iso: string) => new Date(iso);

describe("daily reminder", () => {
  test("fires at the chosen Paris time, then moves to the next day", async () => {
    const state = setDaily(EMPTY_STATE, subscription, "08:30", at("2026-12-17T06:00:00Z"));
    expect(new Date(nextAlarm(state) ?? 0).toISOString()).toBe("2026-12-17T07:30:00.000Z");

    const push = sender();
    const after = await runDue(state, at("2026-12-17T07:30:00.200Z"), push);
    expect(push.send).toHaveBeenCalledWith(subscription, { kind: "daily" });
    expect(new Date(nextAlarm(after) ?? 0).toISOString()).toBe("2026-12-18T07:30:00.000Z");
  });

  test("sends nothing before the time", async () => {
    const state = setDaily(EMPTY_STATE, subscription, "08:30", at("2026-12-17T06:00:00Z"));
    const push = sender();
    expect(await runDue(state, at("2026-12-17T07:00:00Z"), push)).toEqual(state);
    expect(push.send).not.toHaveBeenCalled();
  });
});

describe("test notification", () => {
  test("fires one minute later and keeps the daily reminder", async () => {
    const daily = setDaily(EMPTY_STATE, subscription, "08:30", at("2026-12-17T06:00:00Z"));
    const state = scheduleTest(daily, subscription, at("2026-12-17T06:10:00Z"));
    expect(new Date(nextAlarm(state) ?? 0).toISOString()).toBe("2026-12-17T06:11:00.000Z");

    const push = sender();
    const after = await runDue(state, at("2026-12-17T06:11:00Z"), push);
    expect(push.send).toHaveBeenCalledWith(subscription, { kind: "test" });
    expect(after.testAt).toBeNull();
    expect(new Date(nextAlarm(after) ?? 0).toISOString()).toBe("2026-12-17T07:30:00.000Z");
  });

  test("works without a daily reminder", async () => {
    const state = scheduleTest(EMPTY_STATE, subscription, at("2026-12-17T06:10:00Z"));
    const after = await runDue(state, at("2026-12-17T06:11:00Z"), sender());
    expect(nextAlarm(after)).toBeNull();
  });
});

test("a subscription the push service no longer knows clears the reminder", async () => {
  const state = setDaily(EMPTY_STATE, subscription, "08:30", at("2026-12-17T06:00:00Z"));
  expect(await runDue(state, at("2026-12-17T07:30:00Z"), sender("gone"))).toEqual(EMPTY_STATE);
});

test("a failed send keeps the schedule for the next day", async () => {
  const state = setDaily(EMPTY_STATE, subscription, "08:30", at("2026-12-17T06:00:00Z"));
  const after = await runDue(state, at("2026-12-17T07:30:00Z"), sender("failed"));
  expect(new Date(nextAlarm(after) ?? 0).toISOString()).toBe("2026-12-18T07:30:00.000Z");
});

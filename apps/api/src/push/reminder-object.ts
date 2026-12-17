import type { PushSubscriptionJson } from "@talk/shared";
import { DurableObject } from "cloudflare:workers";

import type { Bindings } from "../app.ts";
import {
  EMPTY_STATE,
  type ReminderGate,
  type ReminderState,
  nextAlarm,
  runDue,
  scheduleTest,
  setDaily,
} from "./reminder.ts";
import { webPushSender } from "./sender.ts";

const KEY = "state";

// One instance per push subscription (one per installed device). It keeps only the
// subscription and the reminder time, never user content (ADR 0008).
export class ReminderScheduler extends DurableObject<Bindings> implements ReminderGate {
  async setDaily(subscription: PushSubscriptionJson, time: string) {
    return this.save(setDaily(await this.load(), subscription, time, new Date()));
  }

  async scheduleTest(subscription: PushSubscriptionJson) {
    return this.save(scheduleTest(await this.load(), subscription, new Date()));
  }

  async clear() {
    await this.ctx.storage.deleteAll();
    await this.ctx.storage.deleteAlarm();
  }

  override async alarm() {
    const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = this.env;
    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
      throw new Error("VAPID keys are not configured");
    }
    const sender = webPushSender({
      subject: VAPID_SUBJECT,
      publicKey: VAPID_PUBLIC_KEY,
      privateKey: VAPID_PRIVATE_KEY,
    });
    const next = await runDue(await this.load(), new Date(), sender);
    if (next.subscription) await this.save(next);
    else await this.clear();
  }

  private async load(): Promise<ReminderState> {
    return (await this.ctx.storage.get<ReminderState>(KEY)) ?? EMPTY_STATE;
  }

  private async save(state: ReminderState): Promise<{ nextAt: number }> {
    await this.ctx.storage.put(KEY, state);
    const at = nextAlarm(state);
    if (at === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(at);
    return { nextAt: at ?? 0 };
  }
}

import { useEffect, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import {
  PushPermissionDenied,
  type PushSupport,
  currentPushSupport,
  currentSubscription,
  subscribeToPush,
} from "../../push/subscription.ts";

const t = messages.reminder;
const DEFAULT_TIME = "08:30";

type Status =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "done"; message: string }
  | { kind: "error"; message: string };

export interface ReminderSettingsProps {
  /** The profile's reminder time (F-03), null when the reminder is off. */
  reminderTime: string | null;
  onReminderTimeChange: (time: string | null) => Promise<void>;
  client?: Pick<ApiClient, "setReminder" | "testReminder" | "deleteReminder">;
  support?: PushSupport;
  subscribe?: typeof subscribeToPush;
  existing?: () => Promise<PushSubscription | null>;
  vapidPublicKey?: string;
}

export function ReminderSettings({
  reminderTime,
  onReminderTimeChange,
  client = api,
  support = currentPushSupport(),
  subscribe = subscribeToPush,
  existing = currentSubscription,
  vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY,
}: ReminderSettingsProps) {
  const [time, setTime] = useState(reminderTime ?? DEFAULT_TIME);
  const [subscribed, setSubscribed] = useState(false);
  const active = subscribed && reminderTime !== null;
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const online = useOnline();

  useEffect(() => {
    if (support !== "supported") return;
    void existing().then((subscription) => {
      setSubscribed(subscription !== null);
    });
  }, [support, existing]);

  if (support !== "supported") {
    return (
      <section className="setting" aria-labelledby="reminder-title">
        <h3 id="reminder-title">{t.title}</h3>
        <p>{support === "install-first" ? t.installFirst : t.unsupported}</p>
      </section>
    );
  }

  async function run(action: () => Promise<string>) {
    setStatus({ kind: "busy" });
    try {
      setStatus({ kind: "done", message: await action() });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof PushPermissionDenied ? t.denied : t.failed,
      });
    }
  }

  const enable = () =>
    run(async () => {
      const subscription = await subscribe(vapidPublicKey);
      await client.setReminder(subscription, time);
      await onReminderTimeChange(time);
      setSubscribed(true);
      return t.enabledAt(time);
    });

  const test = () =>
    run(async () => {
      await client.testReminder(await subscribe(vapidPublicKey));
      return t.testScheduled;
    });

  const disable = () =>
    run(async () => {
      const subscription = await existing();
      if (subscription) {
        await client.deleteReminder(subscription.endpoint);
        await subscription.unsubscribe();
      }
      await onReminderTimeChange(null);
      setSubscribed(false);
      return t.disabled;
    });

  const unavailable = status.kind === "busy" || !online;

  return (
    <details className="setting fold">
      <summary>
        <h3>{t.title}</h3>
        <span className="hint">{active ? t.onState(reminderTime) : t.offState}</span>
      </summary>
      <p>{t.intro}</p>
      {!online && <p className="hint">{t.needsNetwork}</p>}
      <label className="field">
        <span>{t.timeLabel}</span>
        <input
          type="time"
          value={time}
          required
          onChange={(event) => {
            setTime(event.target.value);
          }}
        />
      </label>
      <div className="actions">
        <button
          type="button"
          className="button"
          disabled={unavailable || !time}
          onClick={() => void enable()}
        >
          {active ? t.update : t.enable}
        </button>
        <button
          type="button"
          className="button button-secondary"
          disabled={unavailable}
          onClick={() => void test()}
        >
          {t.test}
        </button>
        {active && (
          <button
            type="button"
            className="button button-secondary"
            disabled={unavailable}
            onClick={() => void disable()}
          >
            {t.disable}
          </button>
        )}
      </div>
      <p role="status" className="status">
        {status.kind === "done" ? status.message : ""}
      </p>
      {status.kind === "error" && <p role="alert">{status.message}</p>}
    </details>
  );
}

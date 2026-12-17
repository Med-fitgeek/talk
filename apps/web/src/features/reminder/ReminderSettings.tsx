import { useEffect, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import {
  PushPermissionDenied,
  type PushSupport,
  currentPushSupport,
  currentSubscription,
  subscribeToPush,
} from "../../push/subscription.ts";

const t = messages.reminder;
// Until the Dexie profile exists (T1.3), the chosen time stays in localStorage.
const STORAGE_KEY = "talk.reminderTime";
const DEFAULT_TIME = "08:30";

type Status =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "done"; message: string }
  | { kind: "error"; message: string };

export interface ReminderSettingsProps {
  client?: Pick<ApiClient, "setReminder" | "testReminder" | "deleteReminder">;
  support?: PushSupport;
  subscribe?: typeof subscribeToPush;
  existing?: () => Promise<PushSubscription | null>;
  vapidPublicKey?: string;
}

export function ReminderSettings({
  client = api,
  support = currentPushSupport(),
  subscribe = subscribeToPush,
  existing = currentSubscription,
  vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY,
}: ReminderSettingsProps) {
  const [time, setTime] = useState(() => localStorage.getItem(STORAGE_KEY) ?? DEFAULT_TIME);
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    if (support !== "supported") return;
    void existing().then((subscription) => {
      setActive(subscription !== null && localStorage.getItem(STORAGE_KEY) !== null);
    });
  }, [support, existing]);

  if (support !== "supported") {
    return (
      <section className="card" aria-labelledby="reminder-title">
        <h2 id="reminder-title">{t.title}</h2>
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
      localStorage.setItem(STORAGE_KEY, time);
      setActive(true);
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
      localStorage.removeItem(STORAGE_KEY);
      setActive(false);
      return t.disabled;
    });

  const busy = status.kind === "busy";

  return (
    <section className="card" aria-labelledby="reminder-title">
      <h2 id="reminder-title">{t.title}</h2>
      <p>{t.intro}</p>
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
          disabled={busy || !time}
          onClick={() => void enable()}
        >
          {active ? t.update : t.enable}
        </button>
        <button
          type="button"
          className="button button-secondary"
          disabled={busy}
          onClick={() => void test()}
        >
          {t.test}
        </button>
        {active && (
          <button
            type="button"
            className="button button-secondary"
            disabled={busy}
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
    </section>
  );
}

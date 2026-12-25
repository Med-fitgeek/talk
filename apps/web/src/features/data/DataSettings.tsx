// F-04: export, import and erasure of everything kept on the device.
import {
  type BackupRefusal,
  disputeExport,
  parisDayOf,
  parseBackup,
  serializeBackup,
} from "@talk/engine";
import type { BackupData } from "@talk/shared";
import { useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { registeredSubscription } from "../../push/subscription.ts";
import type { Store } from "../../storage/index.ts";

const t = messages.data;

type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "refused"; reason: BackupRefusal }
  | { kind: "confirm-import"; data: BackupData }
  | { kind: "confirm-erase" }
  /** The server could not be told: nothing erased yet. */
  | { kind: "reminder-on" }
  /** Erased without the server; `silenced` when this browser dropped the subscription. */
  | { kind: "erased"; silenced: boolean }
  | { kind: "no-dispute" }
  | { kind: "failed" };

export interface DataSettingsProps {
  store: Pick<Store, "exportData" | "importData" | "eraseAll" | "getProfile">;
  client?: Pick<ApiClient, "deleteReminder">;
  existing?: () => Promise<PushSubscription | null>;
  /** Everything on screen was read from the data that has just changed. */
  reload?: () => void;
  download?: (name: string, content: string) => void;
}

export function downloadFile(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** A confirmation is brought above the tab bar. */
function reveal(element: HTMLElement | null) {
  // jsdom has no scrolling.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  element?.scrollIntoView?.({ block: "nearest" });
}

export function DataSettings({
  store,
  client = api,
  existing = registeredSubscription,
  reload = () => {
    window.location.reload();
  },
  download = downloadFile,
}: DataSettingsProps) {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function run(action: () => Promise<void>) {
    setState({ kind: "busy" });
    try {
      await action();
    } catch (error) {
      console.error("Could not handle the data", error);
      setState({ kind: "failed" });
    }
  }

  const exportAll = () =>
    run(async () => {
      const data = await store.exportData();
      download(`talk-export-${parisDayOf(new Date())}.json`, serializeBackup(data));
      setState({ kind: "idle" });
    });

  const exportDisputed = () =>
    run(async () => {
      const file = disputeExport((await store.exportData()).attempts, new Date());
      if (file.cases.length === 0) {
        setState({ kind: "no-dispute" });
        return;
      }
      const name = `talk-contestations-${parisDayOf(new Date())}.json`;
      download(name, JSON.stringify(file, null, 2));
      setState({ kind: "idle" });
    });

  const read = (file: File) =>
    run(async () => {
      const parsed = parseBackup(await file.text());
      setState(
        parsed.ok
          ? { kind: "confirm-import", data: parsed.data }
          : { kind: "refused", reason: parsed.reason },
      );
    });

  const replace = (data: BackupData) =>
    run(async () => {
      // The reminder belongs to the device, not to the data (ADR 0008).
      const { reminderTime } = await store.getProfile();
      await store.importData({ ...data, profile: { ...data.profile, reminderTime } });
      reload();
    });

  async function disableReminder(): Promise<boolean> {
    try {
      const subscription = await existing();
      if (subscription) {
        await client.deleteReminder(subscription.endpoint);
        await subscription.unsubscribe();
      }
      return true;
    } catch (error) {
      console.error("Could not disable the reminder", error);
      return false;
    }
  }

  const erase = () =>
    run(async () => {
      if (!(await disableReminder())) {
        setState({ kind: "reminder-on" });
        return;
      }
      await store.eraseAll();
      reload();
    });

  const eraseAnyway = () =>
    run(async () => {
      const silenced = await existing()
        .then(async (subscription) => (await subscription?.unsubscribe()) ?? true)
        .catch(() => false);
      await store.eraseAll();
      setState({ kind: "erased", silenced });
    });

  const cancel = (
    <button
      type="button"
      className="button button-secondary"
      onClick={() => {
        setState({ kind: "idle" });
      }}
    >
      {t.cancel}
    </button>
  );

  if (state.kind === "erased") {
    return (
      <section aria-labelledby="data-title">
        <h2 id="data-title" className="group-title">
          {t.title}
        </h2>
        <p role="alert">{state.silenced ? t.erasedServerKept : t.erasedMayRing}</p>
        <button type="button" className="button" onClick={reload}>
          {t.reload}
        </button>
      </section>
    );
  }

  const busy = state.kind === "busy";

  return (
    <section aria-labelledby="data-title">
      <h2 id="data-title" className="group-title">
        {t.title}
      </h2>
      <p>{t.intro}</p>
      <p className="hint">{t.inClear}</p>
      <div className="group">
        <button
          type="button"
          className="setting link"
          disabled={busy}
          onClick={() => void exportAll()}
        >
          {t.export}
        </button>
        <button
          type="button"
          className="setting link"
          disabled={busy}
          onClick={() => void exportDisputed()}
        >
          {t.exportDisputed}
        </button>
        {/* The app's row stands for the browser's file chooser. */}
        <label className="setting link file">
          {t.import}
          <input
            type="file"
            className="visually-hidden"
            accept="application/json,.json"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              // Lets the same file be chosen again.
              event.target.value = "";
              if (file) void read(file);
            }}
          />
        </label>
      </div>
      {state.kind === "no-dispute" && <p role="status">{t.noDispute}</p>}
      {state.kind === "refused" && (
        <p role="alert">
          {t.refused[state.reason]} {t.unchanged}
        </p>
      )}
      {state.kind === "confirm-import" && (
        <div className="card confirm" ref={reveal}>
          <p>{t.confirmImport(state.data.attempts.length)}</p>
          <div className="actions">
            <button type="button" className="button" onClick={() => void replace(state.data)}>
              {t.replace}
            </button>
            {cancel}
          </div>
        </div>
      )}
      {state.kind === "confirm-erase" ? (
        <div className="card confirm" ref={reveal}>
          <p>{t.confirmErase}</p>
          <div className="actions">
            <button type="button" className="button button-danger" onClick={() => void erase()}>
              {t.eraseForGood}
            </button>
            {cancel}
          </div>
        </div>
      ) : state.kind === "reminder-on" ? (
        <div className="card confirm" ref={reveal}>
          <p role="alert">{t.reminderStillOn}</p>
          <div className="actions">
            <button type="button" className="button" onClick={() => void erase()}>
              {t.retry}
            </button>
            <button
              type="button"
              className="button button-danger"
              onClick={() => void eraseAnyway()}
            >
              {t.eraseAnyway}
            </button>
            {cancel}
          </div>
        </div>
      ) : (
        <div className="group erase">
          <button
            type="button"
            className="setting link danger"
            disabled={busy}
            onClick={() => {
              setState({ kind: "confirm-erase" });
            }}
          >
            {t.erase}
          </button>
        </div>
      )}
      {state.kind === "failed" && <p role="alert">{t.failed}</p>}
    </section>
  );
}

// F-45, ADR 0019: progress starts again with the new method. Said first, with the export offered,
// and nothing is erased without a confirmation.
import { parisDayOf, serializeBackup } from "@talk/engine";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { downloadFile } from "../data/DataSettings.tsx";

const t = messages.reset;

export function ResetScreen({
  store,
  download = downloadFile,
  reload = () => {
    window.location.reload();
  },
}: {
  store: Pick<Store, "exportData" | "resetProgress">;
  download?: (name: string, content: string) => void;
  reload?: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<"exported" | "failed" | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      console.error("Could not handle the data", error);
      setMessage("failed");
    } finally {
      setBusy(false);
    }
  }

  const exportAll = () =>
    run(async () => {
      const data = await store.exportData();
      download(`talk-export-${parisDayOf(new Date())}.json`, serializeBackup(data));
      setMessage("exported");
    });

  const erase = () =>
    run(async () => {
      await store.resetProgress();
      reload();
    });

  return (
    <section className="card" aria-labelledby="reset-title">
      <h1 id="reset-title">{t.title}</h1>
      <p>{t.intro}</p>
      <p>{t.kept}</p>
      <button
        type="button"
        className="button button-secondary"
        disabled={busy}
        onClick={() => void exportAll()}
      >
        {t.export}
      </button>
      {message === "exported" && <p role="status">{t.exported}</p>}
      {message === "failed" && <p role="alert">{t.failed}</p>}
      {confirming ? (
        <div className="confirm">
          <p>{t.confirm}</p>
          <div className="actions">
            <button
              type="button"
              className="button button-danger"
              disabled={busy}
              onClick={() => void erase()}
            >
              {t.erase}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t.cancel}
            </button>
          </div>
        </div>
      ) : (
        <div className="actions">
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => {
              setConfirming(true);
            }}
          >
            {t.start}
          </button>
        </div>
      )}
    </section>
  );
}

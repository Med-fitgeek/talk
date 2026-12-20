import { messages } from "../../i18n/index.ts";

const t = messages.privacy;

/** F-05: shown on first use; the app opens only once it is acknowledged. */
export function PrivacyNotice({ onAcknowledge }: { onAcknowledge: () => void }) {
  return (
    <section className="card" aria-labelledby="privacy-title">
      <h2 id="privacy-title">{t.title}</h2>
      <p>{t.local}</p>
      <p>{t.external}</p>
      <p className="notice">{t.rule}</p>
      <button type="button" className="button" onClick={onAcknowledge}>
        {t.acknowledge}
      </button>
    </section>
  );
}

/** F-05: the reminder under every free-text field. Link it with aria-describedby. */
export function FieldReminder({ id }: { id: string }) {
  return (
    <span id={id} className="field-hint">
      {t.fieldReminder}
    </span>
  );
}

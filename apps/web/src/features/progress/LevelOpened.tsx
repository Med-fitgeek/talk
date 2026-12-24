// F-24: the opening of a repartie level, said once.
import { messages } from "../../i18n/index.ts";
import { RomanLevels } from "../antique/Roman.tsx";

const t = messages.level;

export function LevelOpened({ level, onSeen }: { level: number; onSeen: () => void }) {
  return (
    <section className="card level-opened" role="status" aria-labelledby="level-opened-title">
      <span className="celebrate" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
        </svg>
      </span>
      <h2 id="level-opened-title">
        <RomanLevels text={t.opened(level)} />
      </h2>
      <p>
        <RomanLevels text={t.content[level] ?? ""} />
      </p>
      <button type="button" className="button button-secondary" onClick={onSeen}>
        {t.acknowledge}
      </button>
    </section>
  );
}

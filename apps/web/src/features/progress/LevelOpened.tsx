// F-24: the opening of a repartie level, said once.
import { messages } from "../../i18n/index.ts";

const t = messages.level;

export function LevelOpened({ level, onSeen }: { level: number; onSeen: () => void }) {
  return (
    <section className="card level-opened" role="status" aria-labelledby="level-opened-title">
      <h2 id="level-opened-title">{t.opened(level)}</h2>
      <p>{t.content[level]}</p>
      <button type="button" className="button" onClick={onSeen}>
        {t.acknowledge}
      </button>
    </section>
  );
}

// F-24: the current repartie level and what opens the next one.
import { type LevelCondition, MAX_REPARTIE_LEVEL, repartieConditions } from "@talk/engine";
import type { Attempt, CorpusEntry, ReviewStateRecord } from "@talk/shared";

import { messages } from "../../i18n/index.ts";
import { RomanLevels } from "../antique/Roman.tsx";
import { format } from "./formats.ts";

const t = messages.level;

export function LevelCard({
  corpus,
  level,
  since,
  attempts,
  states,
}: {
  corpus: readonly CorpusEntry[];
  level: number;
  since?: Date | undefined;
  attempts: readonly Attempt[];
  states: readonly ReviewStateRecord[];
}) {
  const conditions = repartieConditions({ corpus, level, attempts, states, since });
  return (
    <section className="card level-card" aria-labelledby="level-title">
      <details>
        <summary>
          <h2 id="level-title">
            <RomanLevels text={t.title(level)} />
          </h2>
        </summary>
        <p>
          <RomanLevels text={t.content[level] ?? ""} />
        </p>
        {level >= MAX_REPARTIE_LEVEL ? (
          <p className="hint">{t.last}</p>
        ) : (
          <>
            <p className="label">
              <RomanLevels text={t.toOpen(level + 1)} />
            </p>
            <ul>
              {conditions.map((condition) => (
                <li key={condition.kind}>
                  <RomanLevels text={describeCondition(condition)} />
                  {condition.met && <span className="badge">{t.met}</span>}
                </li>
              ))}
            </ul>
            {since && <p className="hint">{t.sinceOpening}</p>}
          </>
        )}
      </details>
    </section>
  );
}

export function describeCondition(condition: LevelCondition): string {
  switch (condition.kind) {
    case "techniques":
      return t.techniques(condition.done, condition.target);
    case "joutes":
      return t.joutes(condition.done, condition.target);
    case "delay":
      return t.delay(
        condition.drills,
        condition.medianMs === null ? null : format.delay(condition.medianMs),
      );
    case "score":
    case "effect": {
      const value = condition.mean === null ? null : format.grade(condition.mean);
      if (condition.kind === "effect") return t.effect(condition.drills, value);
      return t.score(condition.register !== null, condition.drills, value);
    }
  }
}

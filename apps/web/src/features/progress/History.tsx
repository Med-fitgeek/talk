// F-56: every attempt, newest first, those of the tests marked as such.
import { ASSESSMENT_CONSTRAINT, type Attempt } from "@talk/shared";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";
import { AttemptDetail } from "../feedback/AttemptDetail.tsx";

const t = messages.history;
const PAGE = 20;

const date = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function History({ attempts }: { attempts: readonly Attempt[] }) {
  const [shown, setShown] = useState(PAGE);
  if (attempts.length === 0) return <p className="hint">{t.empty}</p>;
  return (
    <section className="card" aria-labelledby="history-title">
      <h2 id="history-title">{t.title}</h2>
      {attempts.slice(0, shown).map((attempt) => (
        <details key={attempt.id} className="attempt">
          <summary>
            <span className="label">{t.types[attempt.exerciseType]}</span>
            {attempt.prompt.constraints.includes(ASSESSMENT_CONSTRAINT) && (
              <span className="badge">{t.test}</span>
            )}
            <span className="attempt-date">{date.format(attempt.createdAt)}</span>
          </summary>
          <p>{attempt.prompt.situation || attempt.prompt.instruction}</p>
          <AttemptDetail attempt={attempt} />
          {attempt.evaluation === null && <p className="hint">{t.notEvaluated}</p>}
          {attempt.metrics.latencyMs !== null && (
            <p className="hint">
              {messages.flashDrill.latency} :{" "}
              {messages.flashDrill.latencyValue(attempt.metrics.latencyMs)}
            </p>
          )}
        </details>
      ))}
      {attempts.length > shown && (
        <button
          type="button"
          className="button button-secondary"
          onClick={() => {
            setShown((n) => n + PAGE);
          }}
        >
          {t.more}
        </button>
      )}
    </section>
  );
}

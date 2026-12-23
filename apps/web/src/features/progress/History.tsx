// F-56: every attempt, newest first, those of the tests marked as such.
import { completedJouteIds } from "@talk/engine";
import { ASSESSMENT_CONSTRAINT, type Attempt } from "@talk/shared";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import { AttemptDetail } from "../feedback/AttemptDetail.tsx";
import { evaluationFailureMessage } from "../feedback/failure.ts";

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

export function History({
  attempts,
  onEvaluate,
  onDispute,
}: {
  onDispute: (attempt: Attempt, disputed: boolean) => void;
  attempts: readonly Attempt[];
  /** Evaluates an answer left without evaluation, and stores the result. */
  onEvaluate: (attempt: Attempt) => Promise<void>;
}) {
  const [shown, setShown] = useState(PAGE);
  if (attempts.length === 0) return <p className="hint">{t.empty}</p>;
  // Only a whole joute has a debrief to ask for.
  const whole = new Set(completedJouteIds(attempts));
  return (
    <section className="card" aria-labelledby="history-title">
      <h2 id="history-title">{t.title}</h2>
      {attempts.slice(0, shown).map((attempt) => {
        const test = attempt.prompt.constraints.includes(ASSESSMENT_CONSTRAINT);
        return (
          <details key={attempt.id} className="attempt">
            <summary>
              <span className="label">{t.types[attempt.exerciseType]}</span>
              {test && <span className="badge">{t.test}</span>}
              <span className="attempt-date">{date.format(attempt.createdAt)}</span>
            </summary>
            <p>
              {attempt.joute
                ? attempt.prompt.instruction
                : attempt.prompt.situation || attempt.prompt.instruction}
            </p>
            <AttemptDetail
              attempt={attempt}
              onDispute={(disputed) => {
                onDispute(attempt, disputed);
              }}
            />
            {attempt.evaluation === null && <p className="hint">{t.notEvaluated}</p>}
            {/* A test resumes its evaluations from its results (ADR 0013); a joute is debriefed
                whole, silent turns included. */}
            {attempt.evaluation === null &&
              !test &&
              (attempt.joute ? whole.has(attempt.joute.id) : attempt.answerText !== "") && (
                <Evaluate attempt={attempt} onEvaluate={onEvaluate} />
              )}
            {attempt.joute && (
              <p>
                <span className="label">{messages.attempt.theirLine} : </span>
                {attempt.prompt.situation}
              </p>
            )}
            {attempt.metrics.latencyMs !== null && (
              <p className="hint">
                {messages.flashDrill.latency} :{" "}
                {messages.flashDrill.latencyValue(attempt.metrics.latencyMs)}
              </p>
            )}
          </details>
        );
      })}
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

function Evaluate({
  attempt,
  onEvaluate,
}: {
  attempt: Attempt;
  onEvaluate: (attempt: Attempt) => Promise<void>;
}) {
  const online = useOnline();
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function evaluate() {
    setRunning(true);
    setFailure(null);
    try {
      await onEvaluate(attempt);
    } catch (error: unknown) {
      console.error("Could not evaluate the attempt", error);
      setFailure(evaluationFailureMessage(error));
      setRunning(false);
    }
  }

  return (
    <>
      {!online && <p className="hint">{t.evaluateNeedsNetwork}</p>}
      {failure && <p role="alert">{failure}</p>}
      {running ? (
        <p role="status" className="status">
          {messages.feedback.evaluating}
        </p>
      ) : (
        <button
          type="button"
          className="button button-secondary"
          disabled={!online}
          onClick={() => void evaluate()}
        >
          {attempt.joute ? t.askDebrief : t.evaluate}
        </button>
      )}
    </>
  );
}

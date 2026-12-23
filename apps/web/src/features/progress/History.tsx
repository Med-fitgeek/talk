// F-56: every attempt, newest first and by day, those of the tests marked as such.
import { completedJouteIds, parisDayOf } from "@talk/engine";
import {
  ASSESSMENT_CONSTRAINT,
  type Attempt,
  type CorpusEntry,
  JouteTurnEvaluation,
  ProductionEvaluation,
  RepartieEvaluation,
  StructurationEvaluation,
} from "@talk/shared";
import { Fragment, useState } from "react";

import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import { AttemptDetail } from "../feedback/AttemptDetail.tsx";
import { evaluationFailureMessage } from "../feedback/failure.ts";
import { productionOf } from "../feedback/stored-evaluation.ts";
import { format } from "./formats.ts";

const t = messages.history;
const PAGE = 20;

const time = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  hour: "2-digit",
  minute: "2-digit",
});

const longDay = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** A Paris day (YYYY-MM-DD) as a heading. */
function dayTitle(day: string, now: Date): string {
  const today = parisDayOf(now);
  if (day === today) return t.today;
  const before = new Date(Date.parse(`${today}T12:00:00Z`) - 86_400_000).toISOString();
  if (day === before.slice(0, 10)) return t.yesterday;
  return longDay.format(new Date(`${day}T12:00:00Z`));
}

/** What the exercise was about: the line heard, the topic, or the word or figure. */
function subject(attempt: Attempt, corpus: readonly CorpusEntry[]): string {
  if (attempt.exerciseType === "production") {
    const item = corpus.find((entry) => entry.id === attempt.itemIds[0]);
    if (item?.kind === "word") return item.form;
    if (item?.kind === "figure") return item.name;
    return attempt.prompt.instruction;
  }
  if (attempt.exerciseType === "flash-drill") {
    // A drill keeps the context, then the line.
    const line = attempt.prompt.situation.trim().split("\n").at(-1);
    return line === undefined || line === "" ? attempt.prompt.instruction : line;
  }
  return attempt.prompt.situation || attempt.prompt.instruction;
}

/** A production is valid or not; anything else shows the mean of its grades. */
function result(attempt: Attempt): string {
  if (attempt.answerText === "") return messages.attempt.noAnswer;
  if (attempt.evaluation === null) return t.pending;
  if (ProductionEvaluation.safeParse(attempt.evaluation).success) {
    return productionOf(attempt)?.valid ? t.valid : t.invalid;
  }
  const talk = StructurationEvaluation.safeParse(attempt.evaluation).data;
  const criteria = talk
    ? { ...talk.criteria, concision: talk.concision }
    : (
        RepartieEvaluation.safeParse(attempt.evaluation).data ??
        JouteTurnEvaluation.safeParse(attempt.evaluation).data
      )?.criteria;
  const scores = Object.values(criteria ?? {}).map((c) => c.score);
  if (scores.length === 0) return "";
  return format.grade(scores.reduce<number>((sum, score) => sum + score, 0) / scores.length);
}

export function History({
  attempts,
  corpus,
  now,
  onEvaluate,
  onDispute,
}: {
  corpus: readonly CorpusEntry[];
  now: Date;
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
    <section className="attempts" aria-labelledby="history-title">
      <h2 id="history-title" className="visually-hidden">
        {t.title}
      </h2>
      {attempts.slice(0, shown).map((attempt, index) => {
        const day = parisDayOf(attempt.createdAt);
        const previous = attempts[index - 1];
        const newDay = !previous || parisDayOf(previous.createdAt) !== day;
        const test = attempt.prompt.constraints.includes(ASSESSMENT_CONSTRAINT);
        return (
          <Fragment key={attempt.id}>
            {newDay && <h3 className="day">{dayTitle(day, now)}</h3>}
            <details className="attempt">
              <summary>
                <span className="attempt-text">
                  <span className="attempt-subject">{subject(attempt, corpus)}</span>
                  <span className="attempt-meta">
                    <span>{t.types[attempt.exerciseType]}</span>
                    {" · "}
                    <span>{time.format(attempt.createdAt)}</span>
                    {test && <span className="badge">{t.test}</span>}
                  </span>
                </span>
                <span className="attempt-result">{result(attempt)}</span>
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
          </Fragment>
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

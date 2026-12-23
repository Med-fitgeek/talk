// The end of a test (ADR 0012): missing evaluations are asked for, then the aggregates and every
// answer are shown.
import { assessmentScores } from "@talk/engine";
import {
  type Assessment,
  type AssessmentScores,
  type Attempt,
  type CorpusEntry,
  RepartieEvaluation,
  StructurationEvaluation,
} from "@talk/shared";
import { useEffect, useRef, useState } from "react";

import type { ApiClient } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { CriteriaList } from "../feedback/criteria.tsx";
import { evaluationFailureMessage } from "../feedback/failure.ts";
import { evaluateAttempt } from "./answers.ts";

const t = messages.assessment;
const tf = messages.feedback;

type Status =
  { kind: "evaluating"; number: number; total: number } | { kind: "failed"; message: string };

export function Results({
  corpus,
  assessment,
  attempts,
  store,
  client,
  onAttempt,
  onScored,
}: {
  corpus: readonly CorpusEntry[];
  assessment: Assessment;
  attempts: readonly Attempt[];
  store: Pick<Store, "updateAttempt" | "updateAssessment">;
  client: Pick<ApiClient, "evaluate">;
  onAttempt: (attempt: Attempt) => void;
  onScored: (assessment: Assessment) => void;
}) {
  const online = useOnline();
  const [status, setStatus] = useState<Status | null>(null);
  const [run, setRun] = useState(0);
  const running = useRef(false);
  const own = assessment.attemptIds.flatMap((id) => attempts.find((a) => a.id === id) ?? []);

  async function score() {
    const evaluated = [...own];
    const missing = evaluated.filter((a) => a.answerText !== "" && a.evaluation === null);
    for (const [i, attempt] of missing.entries()) {
      setStatus({ kind: "evaluating", number: i + 1, total: missing.length });
      const changes = await evaluateAttempt(corpus, attempt, client);
      const updated = await store.updateAttempt(attempt.id, changes);
      evaluated[evaluated.indexOf(attempt)] = updated;
      onAttempt(updated);
    }
    const scores = assessmentScores({ attempts: evaluated, answers: assessment.answers });
    if (!scores) throw new Error("An evaluation is still missing");
    onScored(await store.updateAssessment(assessment.id, { scores }));
  }

  // Once, then again on "Réessayer"; also under StrictMode's double effects.
  useEffect(() => {
    if (assessment.scores !== null || !online || running.current) return;
    running.current = true;
    void score()
      .catch((error: unknown) => {
        console.error("Could not score the test", error);
        setStatus({ kind: "failed", message: evaluationFailureMessage(error) });
      })
      .finally(() => {
        running.current = false;
      });
    // `score` reads what is stored when the run starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, run]);

  return (
    <section className="card" aria-labelledby="results-title">
      <h2 id="results-title">{t.results}</h2>
      {assessment.scores === null ? (
        !online ? (
          <p role="status">{tf.offline}</p>
        ) : status?.kind === "failed" ? (
          <>
            <p role="alert">{status.message}</p>
            <button
              type="button"
              className="button"
              onClick={() => {
                setStatus(null);
                setRun((n) => n + 1);
              }}
            >
              {t.retry}
            </button>
          </>
        ) : (
          <p role="status" className="status">
            {status ? t.evaluating(status.number, status.total) : tf.evaluating}
          </p>
        )
      ) : (
        <>
          <Summary scores={assessment.scores} />
          <h3>{t.detail}</h3>
          {own.map((attempt) => (
            <ExerciseDetail key={attempt.id} attempt={attempt} />
          ))}
          {assessment.answers.map((answer) => (
            <AnswerDetail key={answer.itemId} answer={answer} corpus={corpus} />
          ))}
        </>
      )}
    </section>
  );
}

const decimal = (value: number) => value.toFixed(1).replace(".", ",");

function Summary({ scores }: { scores: AssessmentScores }) {
  const m = messages.flashDrill;
  const grade = (value: number | null) =>
    value === null ? m.unmeasured : t.criterionMean(decimal(value));
  const rows: [string, string][] = [
    ...Object.entries(scores.repartie).map(([name, value]): [string, string] => [
      tf.criteria[name as keyof typeof scores.repartie],
      grade(value),
    ]),
    [t.structure, grade(scores.structure)],
    [t.latency, scores.latencyMs === null ? m.unmeasured : m.latencyValue(scores.latencyMs)],
    [t.rate, scores.wordsPerMinute === null ? m.unmeasured : m.rateValue(scores.wordsPerMinute)],
    [t.sentences, t.right(scores.sentences.correct, scores.sentences.total)],
    [t.excerpts, t.right(scores.excerpts.correct, scores.excerpts.total)],
  ];
  return (
    <dl className="measures">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A drill or a talk: the answer, then the rubric, the advice and the model answers. */
function ExerciseDetail({ attempt }: { attempt: Attempt }) {
  const drill = RepartieEvaluation.safeParse(attempt.evaluation);
  const talk = StructurationEvaluation.safeParse(attempt.evaluation);
  const evaluation = drill.data ?? talk.data;
  return (
    <details>
      <summary>{attempt.prompt.situation}</summary>
      <p>
        <span className="label">{t.yourAnswer} : </span>
        {attempt.answerText === "" ? t.noAnswer : attempt.answerText}
      </p>
      {drill.success && <CriteriaList criteria={drill.data.criteria} />}
      {talk.success && (
        <CriteriaList criteria={{ ...talk.data.criteria, concision: talk.data.concision }} />
      )}
      {evaluation && (
        <>
          <h4>{tf.improvement}</h4>
          <p>{evaluation.improvement}</p>
        </>
      )}
      {drill.success && (
        <>
          <h4>{tf.modelAnswers}</h4>
          <ul className="model-answers">
            {drill.data.modelAnswers.map((model) => (
              <li key={model.text}>
                <p>{model.text}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {talk.success && (
        <>
          <h4>{messages.speaking.restructured}</h4>
          <p>{talk.data.restructured}</p>
        </>
      )}
    </details>
  );
}

function AnswerDetail({
  answer,
  corpus,
}: {
  answer: Assessment["answers"][number];
  corpus: readonly CorpusEntry[];
}) {
  const item = corpus.find((e) => e.id === answer.itemId);
  const figureName = (id: string) => {
    const figure = corpus.find((e) => e.id === id);
    return figure?.kind === "figure" ? figure.name : id;
  };
  if (item?.kind !== "sentence" && item?.kind !== "excerpt") return null;
  const given = item.kind === "excerpt" ? figureName(answer.answer) : answer.answer;
  return (
    <details>
      <summary>
        {answer.correct ? t.correct : t.wrong} :{" "}
        {item.kind === "sentence" ? item.sentence : item.text}
      </summary>
      <p>
        <span className="label">{t.yourAnswer} : </span>
        {given === "" ? t.noAnswer : given}
      </p>
      <p>
        <span className="label">{item.kind === "sentence" ? t.accepted : t.expectedFigure} : </span>
        {item.kind === "sentence" ? item.accepted.join(", ") : figureName(item.figure)}
      </p>
    </details>
  );
}

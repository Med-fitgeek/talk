import { type FlashDrill, rapiditeScore } from "@talk/engine";
import type {
  AttemptUpdate,
  EvaluateRequest,
  NewAttempt,
  RepartieEvaluation,
  RepartieSelfEvaluation,
} from "@talk/shared";
import { useEffect, useRef, useState } from "react";

import { type ApiClient, ApiError } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import type { DrillAnswer } from "../flash-drill/FlashDrill.tsx";
import { objective } from "../flash-drill/objective.ts";
import { parsePartialJson } from "./partial-json.ts";

const t = messages.feedback;
const td = messages.flashDrill;

const RUBRIC_VERSION = "repartie-v1";
const MAX_ANSWER_LENGTH = 2000;
type CriterionKey = keyof RepartieEvaluation["criteria"];
/** Criteria the learner rates; "rapidite" is measured, "technique" only exists when imposed. */
const SELF_CRITERIA = ["pertinence", "ton", "concision", "effet"] as const;
const SCORES = [0, 1, 2, 3] as const;

type Status =
  | { kind: "evaluating"; preview: string }
  | { kind: "done"; evaluation: RepartieEvaluation }
  | { kind: "failed"; message: string }
  | { kind: "offline" }
  | { kind: "no-answer" };

export interface FeedbackProps {
  drill: FlashDrill;
  answer: DrillAnswer;
  client: Pick<ApiClient, "evaluate">;
  store: Pick<Store, "addAttempt" | "updateAttempt">;
  onNext: () => void;
  /** Called with the validated evaluation, e.g. to count the imposed technique's production. */
  onEvaluated?: (evaluation: RepartieEvaluation, at: Date) => void;
}

/**
 * F-60, F-61: the attempt is stored at once, evaluated in the background while the learner may
 * rate it, then shown criterion by criterion as it streams (NF-01).
 */
export function Feedback({ drill, answer, client, store, onNext, onEvaluated }: FeedbackProps) {
  const imposed = drill.imposedTechniqueId !== null;
  const selfCriteria: readonly CriterionKey[] = imposed
    ? [...SELF_CRITERIA, "technique"]
    : SELF_CRITERIA;
  const online = useOnline();
  const answered = answer.answerText !== "";
  const [status, setStatus] = useState<Status>(() =>
    !answered
      ? { kind: "no-answer" }
      : online
        ? { kind: "evaluating", preview: "" }
        : { kind: "offline" },
  );
  const [selfStep, setSelfStep] = useState<"rating" | "done">(answered ? "rating" : "done");
  const [selfScores, setSelfScores] = useState<Partial<Record<CriterionKey, number>>>({});
  const [selfEvaluation, setSelfEvaluation] = useState<RepartieSelfEvaluation | null>(null);
  /** Id of the stored attempt; null if storing failed (the drill goes on without it). */
  const attemptId = useRef<Promise<string | null> | null>(null);

  function saveToAttempt(changes: AttemptUpdate) {
    void attemptId.current
      ?.then((id) => (id === null ? undefined : store.updateAttempt(id, changes)))
      .catch((error: unknown) => {
        console.error("Could not update the attempt", error);
      });
  }

  useEffect(() => {
    // Once per answer, also under StrictMode's double effects.
    if (attemptId.current) return;
    attemptId.current = store.addAttempt(newAttempt(drill, answer)).then(
      (attempt) => attempt.id,
      (error: unknown) => {
        console.error("Could not store the attempt", error);
        return null;
      },
    );
    if (status.kind !== "evaluating") return;
    let preview = "";
    client
      .evaluate(evaluateRequest(drill, answer), {
        onDelta: (text) => {
          preview += text;
          setStatus({ kind: "evaluating", preview });
        },
        onRetry: () => {
          preview = "";
          setStatus({ kind: "evaluating", preview });
        },
      })
      .then(
        ({ evaluation, promptVersion, rubricVersion, model }) => {
          setStatus({ kind: "done", evaluation });
          saveToAttempt({ evaluation, promptVersion, rubricVersion, model });
          onEvaluated?.(evaluation, new Date());
        },
        (error: unknown) => {
          setStatus({ kind: "failed", message: failureMessage(error) });
        },
      );
    // Runs once per mounted answer; the drill screen remounts this component for the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submitSelfEvaluation() {
    const scores = completeSelfScores(selfScores, imposed);
    if (!scores) return;
    const value: RepartieSelfEvaluation = { rubricVersion: RUBRIC_VERSION, scores };
    setSelfEvaluation(value);
    setSelfStep("done");
    saveToAttempt({ selfEvaluation: value });
  }

  const rapidite = rapiditeScore({
    answered,
    latencyMs: answer.metrics.latencyMs,
    timeLimitSeconds: drill.timeLimitSeconds,
  });

  return (
    <section className="card" aria-labelledby="feedback-title">
      <h2 id="feedback-title">{t.title}</h2>
      <blockquote className="their-line">{drill.scenario.theirLine}</blockquote>
      {answered ? (
        <p>
          <span className="label">{td.answerLabel} : </span>
          {answer.answerText}
        </p>
      ) : (
        <p>{t.noAnswer}</p>
      )}

      {selfStep === "rating" ? (
        <SelfRating
          criteria={selfCriteria}
          imposed={imposed}
          scores={selfScores}
          onChange={(key, score) => {
            setSelfScores((current) => ({ ...current, [key]: score }));
          }}
          onSubmit={submitSelfEvaluation}
          onSkip={() => {
            setSelfStep("done");
          }}
        />
      ) : (
        <>
          <dl className="metrics">
            <dt>{td.latency}</dt>
            <dd>
              {answer.metrics.latencyMs === null
                ? td.unmeasured
                : td.latencyValue(answer.metrics.latencyMs)}
            </dd>
            {answer.answerMode === "voice" && (
              <>
                <dt>{td.rate}</dt>
                <dd>
                  {answer.metrics.wordsPerMinute === null
                    ? td.unmeasured
                    : td.rateValue(answer.metrics.wordsPerMinute)}
                </dd>
              </>
            )}
          </dl>
          <ol className="criteria">
            <li>
              <span className="criterion-name">{t.criteria.rapidite}</span>
              <span className="criterion-score">
                {rapidite === null ? td.unmeasured : t.score(rapidite)}
              </span>
              <p className="criterion-why">
                {rapidite === null ? t.rapiditeUnmeasured : t.rapiditeMeasured}
              </p>
            </li>
          </ol>
          <EvaluationView status={status} drill={drill} selfEvaluation={selfEvaluation} />
        </>
      )}

      {selfStep === "done" && (
        <button type="button" className="button" onClick={onNext}>
          {td.next}
        </button>
      )}
    </section>
  );
}

function SelfRating({
  criteria,
  imposed,
  scores,
  onChange,
  onSubmit,
  onSkip,
}: {
  criteria: readonly CriterionKey[];
  imposed: boolean;
  scores: Partial<Record<CriterionKey, number>>;
  onChange: (key: CriterionKey, score: number) => void;
  onSubmit: () => void;
  onSkip: () => void;
}) {
  const complete = completeSelfScores(scores, imposed) !== null;
  return (
    <div className="self-rating">
      <h3>{t.selfTitle}</h3>
      <p className="hint">{t.selfIntro}</p>
      {criteria.map((key) => (
        <fieldset key={key} className="choice">
          <legend>{t.criteria[key]}</legend>
          {SCORES.map((score) => (
            <label key={score}>
              <input
                type="radio"
                name={`self-${key}`}
                checked={scores[key] === score}
                onChange={() => {
                  onChange(key, score);
                }}
              />{" "}
              {t.scoreOption(score)}
            </label>
          ))}
        </fieldset>
      ))}
      <div className="actions">
        <button type="button" className="button" disabled={!complete} onClick={onSubmit}>
          {t.selfSubmit}
        </button>
        <button type="button" className="button button-secondary" onClick={onSkip}>
          {t.selfSkip}
        </button>
      </div>
    </div>
  );
}

function EvaluationView({
  status,
  drill,
  selfEvaluation,
}: {
  status: Status;
  drill: FlashDrill;
  selfEvaluation: RepartieSelfEvaluation | null;
}) {
  if (status.kind === "no-answer") return null;
  if (status.kind === "offline") return <p role="status">{t.offline}</p>;
  if (status.kind === "failed") return <p role="alert">{status.message}</p>;

  const evaluation: Partial<RepartieEvaluation> =
    status.kind === "done" ? status.evaluation : preview(status.preview);
  const techniqueName = (id: string) => drill.techniques.find((x) => x.id === id)?.name ?? id;
  const criteria = Object.entries(evaluation.criteria ?? {}) as [
    CriterionKey,
    Partial<RepartieEvaluation["criteria"]["pertinence"]> | undefined,
  ][];

  return (
    <div aria-busy={status.kind === "evaluating"}>
      <ol className="criteria">
        {criteria.map(([key, criterion]) =>
          typeof criterion?.score === "number" ? (
            <li key={key}>
              <span className="criterion-name">{t.criteria[key]}</span>
              <span className="criterion-score">{t.score(criterion.score)}</span>
              {selfEvaluation?.scores[key] !== undefined && (
                <span className="criterion-self">{t.yourScore(selfEvaluation.scores[key])}</span>
              )}
              {criterion.justification && (
                <p className="criterion-why">{criterion.justification}</p>
              )}
            </li>
          ) : null,
        )}
      </ol>
      {status.kind === "evaluating" && (
        <p role="status" className="status">
          {t.evaluating}
        </p>
      )}
      {typeof evaluation.improvement === "string" && (
        <>
          <h3>{t.improvement}</h3>
          <p>{evaluation.improvement}</p>
        </>
      )}
      {Array.isArray(evaluation.modelAnswers) && evaluation.modelAnswers.length > 0 && (
        <>
          <h3>{t.modelAnswers}</h3>
          <ul className="model-answers">
            {evaluation.modelAnswers.map((model, index) =>
              typeof model.text === "string" ? (
                <li key={index}>
                  {typeof model.technique === "string" && (
                    <span className="tag">{techniqueName(model.technique)}</span>
                  )}
                  <p>{model.text}</p>
                </li>
              ) : null,
            )}
          </ul>
        </>
      )}
      {status.kind === "done" && (
        <p>
          <span className="label">{t.detected} : </span>
          {status.evaluation.detectedTechniques.length === 0
            ? t.noneDetected
            : status.evaluation.detectedTechniques.map(techniqueName).join(", ")}
        </p>
      )}
      {status.kind === "done" && status.evaluation.privacyFlag && (
        <p className="notice">{t.privacyFlag}</p>
      )}
    </div>
  );
}

/** What the streamed text shows so far; any shape is possible until "done". */
function preview(text: string): Partial<RepartieEvaluation> {
  const value = parsePartialJson(text);
  return typeof value === "object" && value !== null ? value : {};
}

function completeSelfScores(
  scores: Partial<Record<CriterionKey, number>>,
  imposed: boolean,
): RepartieSelfEvaluation["scores"] | null {
  const { pertinence, ton, concision, effet, technique } = scores;
  if (pertinence === undefined || ton === undefined || concision === undefined) return null;
  if (effet === undefined) return null;
  if (!imposed) return { pertinence, ton, concision, effet };
  return technique === undefined ? null : { pertinence, ton, concision, effet, technique };
}

function newAttempt(drill: FlashDrill, answer: DrillAnswer): NewAttempt {
  return {
    sessionId: null,
    exerciseType: "flash-drill",
    itemIds: [drill.scenario.id, ...(drill.imposedTechniqueId ? [drill.imposedTechniqueId] : [])],
    prompt: {
      situation: `${drill.scenario.context}\n${drill.scenario.theirLine}`,
      instruction: objective(drill),
      constraints: [
        `register:${drill.scenario.register}`,
        `timeLimitSeconds:${String(drill.timeLimitSeconds)}`,
      ],
    },
    answerMode: answer.answerMode,
    answerText: answer.answerText,
    transcript: answer.transcript,
    metrics: answer.metrics,
    evaluation: null,
    selfEvaluation: null,
    disputed: false,
    promptVersion: null,
    rubricVersion: null,
    model: null,
  };
}

function evaluateRequest(drill: FlashDrill, answer: DrillAnswer): EvaluateRequest {
  const { scenario } = drill;
  return {
    exerciseType: "flash-drill",
    rubricVersion: RUBRIC_VERSION,
    scenario: {
      id: scenario.id,
      context: scenario.context,
      theirLine: scenario.theirLine,
      register: scenario.register,
    },
    techniques: drill.techniques.map(({ id, name, principle, whenToUse, whenToAvoid }) => ({
      id,
      name,
      principle,
      whenToUse,
      whenToAvoid,
    })),
    imposedTechniqueId: drill.imposedTechniqueId,
    timeLimitSeconds: drill.timeLimitSeconds,
    answer: answer.answerText.slice(0, MAX_ANSWER_LENGTH),
    metrics: answer.metrics,
  };
}

function failureMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "daily_quota_exceeded" && error.resetsOn) return t.quota(error.resetsOn);
    if (error.code === "monthly_budget_exceeded") return t.budget;
  }
  return t.failed;
}

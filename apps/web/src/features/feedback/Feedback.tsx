import { type FlashDrill, rapiditeScore } from "@talk/engine";
import type {
  AttemptUpdate,
  EvaluateRequest,
  NewAttempt,
  RepartieEvaluation,
  RepartieSelfEvaluation,
} from "@talk/shared";
import { useEffect, useRef, useState } from "react";

import { Replay } from "../exercise/Replay.tsx";
import { tie } from "../exercise/tie.ts";
import { useStartAtTop } from "../exercise/useStartAtTop.ts";
import type { ApiClient } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import type { DrillAnswer } from "../flash-drill/FlashDrill.tsx";
import { objective } from "../flash-drill/objective.ts";
import { CriteriaList, SelfRating } from "./criteria.tsx";
import { DisputeButton } from "./DisputeButton.tsx";
import { evaluationFailureMessage } from "./failure.ts";
import { parsePartialJson } from "./partial-json.ts";

const t = messages.feedback;
const td = messages.flashDrill;

const RUBRIC_VERSION = "repartie-v1";
const MAX_ANSWER_LENGTH = 2000;
type CriterionKey = keyof RepartieEvaluation["criteria"];
/** Criteria the learner rates; "rapidite" is measured, "technique" only exists when imposed. */
const SELF_CRITERIA = ["pertinence", "ton", "concision", "effet"] as const;

type Status =
  | { kind: "evaluating"; preview: string }
  | { kind: "done"; evaluation: RepartieEvaluation }
  | { kind: "failed"; message: string }
  | { kind: "offline" }
  | { kind: "no-answer" };

/** What the correction needs of a drill: a scenario of the corpus, or a line of a lesson. */
export type GradedDrill = Omit<FlashDrill, "scenario" | "timeLimitSeconds"> & {
  /** null without a chrono: no speed is measured (ADR 0022). */
  timeLimitSeconds: number | null;
  scenario: Pick<FlashDrill["scenario"], "id" | "context" | "theirLine" | "register">;
};

/** Keeps the learner from moving on until a correction has arrived (a notion's path). */
export interface CorrectionGate {
  retryLabel: string;
  onRetry: () => void;
}

export interface FeedbackProps {
  drill: GradedDrill;
  gate?: CorrectionGate | undefined;
  answer: DrillAnswer;
  client: Pick<ApiClient, "evaluate">;
  store: Pick<Store, "addAttempt" | "updateAttempt">;
  onNext: () => void;
  nextLabel?: string | undefined;
  /** Called with the validated evaluation, e.g. to count the imposed technique's production. */
  onEvaluated?: (evaluation: RepartieEvaluation, at: Date) => void;
}

/**
 * F-60, F-61: the attempt is stored at once, evaluated in the background while the learner may
 * rate it, then shown criterion by criterion as it streams (NF-01).
 */
export function Feedback({
  drill,
  answer,
  client,
  store,
  onNext,
  nextLabel,
  onEvaluated,
  gate,
}: FeedbackProps) {
  const figure = drill.imposedFigure;
  const imposed = drill.imposedTechniqueId !== null || figure !== undefined;
  const labels = figure ? { technique: messages.notion.figureCriterion } : undefined;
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
          if (evaluation.rubricVersion !== RUBRIC_VERSION) {
            setStatus({ kind: "failed", message: t.failed });
            return;
          }
          setStatus({ kind: "done", evaluation });
          saveToAttempt({ evaluation, promptVersion, rubricVersion, model });
          onEvaluated?.(evaluation, new Date());
        },
        (error: unknown) => {
          setStatus({ kind: "failed", message: evaluationFailureMessage(error) });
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

  const timed = drill.timeLimitSeconds !== null;
  const rapidite =
    drill.timeLimitSeconds === null
      ? null
      : rapiditeScore({
          answered,
          latencyMs: answer.metrics.latencyMs,
          timeLimitSeconds: drill.timeLimitSeconds,
        });

  useStartAtTop(selfStep);

  const evaluation: Partial<RepartieEvaluation> =
    status.kind === "done"
      ? status.evaluation
      : status.kind === "evaluating"
        ? preview(status.preview)
        : {};
  const techniqueName = (id: string) =>
    id === figure?.id ? figure.name : (drill.techniques.find((x) => x.id === id)?.name ?? id);

  const said = (
    <>
      {answer.recording && <Replay recording={answer.recording} />}
      <blockquote className="their-line quoted">{tie(drill.scenario.theirLine)}</blockquote>
      {answered ? (
        <p>
          <span className="label">{td.answerLabel} : </span>
          {answer.answerText}
        </p>
      ) : (
        <p>{t.noAnswer}</p>
      )}
    </>
  );

  return (
    <section className="card" aria-labelledby="feedback-title">
      <h1 id="feedback-title">{t.title}</h1>

      {selfStep === "rating" ? (
        <>
          {said}
          <SelfRating
            criteria={selfCriteria}
            labels={labels}
            scores={selfScores}
            onChange={(key, score) => {
              setSelfScores((current) => ({ ...current, [key]: score }));
            }}
            onSubmit={submitSelfEvaluation}
            onSkip={() => {
              setSelfStep("done");
            }}
          />
        </>
      ) : (
        <div aria-busy={status.kind === "evaluating"}>
          {status.kind === "evaluating" && (
            <p role="status" className="status loading">
              {t.evaluating}
            </p>
          )}
          {status.kind === "offline" && (
            <p role="status" className="notice">
              {t.offline}
            </p>
          )}
          {status.kind === "failed" && (
            <p role="alert" className="notice">
              {status.message}
            </p>
          )}
          {typeof evaluation.improvement === "string" && (
            <div className="tip">
              <h2>{t.improvement}</h2>
              <p>{evaluation.improvement}</p>
            </div>
          )}
          {said}
          <dl className="metrics">
            {timed && (
              <>
                <dt>{td.latency}</dt>
                <dd>
                  {answer.metrics.latencyMs === null
                    ? td.unmeasured
                    : td.latencyValue(answer.metrics.latencyMs)}
                </dd>
              </>
            )}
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
          <CriteriaList<CriterionKey | "rapidite">
            criteria={{
              ...(timed
                ? {
                    rapidite: {
                      score: rapidite,
                      justification: rapidite === null ? t.rapiditeUnmeasured : t.rapiditeMeasured,
                    },
                  }
                : {}),
              ...evaluation.criteria,
            }}
            self={selfEvaluation?.scores}
            labels={labels}
          >
            {Array.isArray(evaluation.modelAnswers) && evaluation.modelAnswers.length > 0 && (
              <>
                <h2>{t.modelAnswers}</h2>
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
          </CriteriaList>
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
          {status.kind === "done" && (
            <DisputeButton
              onChange={(disputed) => {
                saveToAttempt({ disputed });
              }}
            />
          )}
        </div>
      )}

      {selfStep === "done" && (
        <div className="foot">
          {gate && status.kind !== "done" && status.kind !== "evaluating" ? (
            <button type="button" className="button" onClick={gate.onRetry}>
              {gate.retryLabel}
            </button>
          ) : (
            <button
              type="button"
              className="button"
              disabled={gate !== undefined && status.kind === "evaluating"}
              onClick={onNext}
            >
              {nextLabel ?? td.next}
            </button>
          )}
        </div>
      )}
    </section>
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

export function newAttempt(drill: GradedDrill, answer: DrillAnswer): NewAttempt {
  return {
    sessionId: null,
    exerciseType: "flash-drill",
    itemIds: [
      drill.scenario.id,
      ...(drill.imposedTechniqueId ? [drill.imposedTechniqueId] : []),
      ...(drill.imposedFigure ? [drill.imposedFigure.id] : []),
    ],
    prompt: {
      situation: `${drill.scenario.context}\n${drill.scenario.theirLine}`,
      instruction: objective(drill),
      constraints: [
        `register:${drill.scenario.register}`,
        `timeLimitSeconds:${drill.timeLimitSeconds === null ? "none" : String(drill.timeLimitSeconds)}`,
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

export function evaluateRequest(drill: GradedDrill, answer: DrillAnswer): EvaluateRequest {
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
    ...(drill.imposedFigure ? { imposedFigure: drill.imposedFigure } : {}),
    timeLimitSeconds: drill.timeLimitSeconds,
    answerMode: answer.answerMode,
    answer: answer.answerText.slice(0, MAX_ANSWER_LENGTH),
    metrics: answer.metrics,
  };
}

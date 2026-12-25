import { type ProductionItem, isValidProduction } from "@talk/engine";
import {
  type AttemptUpdate,
  type NewAttempt,
  type ProductionEvaluateRequest,
  type ProductionEvaluation,
  type ProductionRegister,
  type ProductionSelfEvaluation,
  productionItemCard,
} from "@talk/shared";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { useStartAtTop } from "../exercise/useStartAtTop.ts";
import type { ApiClient } from "../../api/client.ts";
import type { CorrectionGate } from "../feedback/Feedback.tsx";
import { Replay } from "../exercise/Replay.tsx";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { CriteriaList, SelfRating } from "../feedback/criteria.tsx";
import { DisputeButton } from "../feedback/DisputeButton.tsx";
import { evaluationFailureMessage } from "../feedback/failure.ts";
import { parsePartialJson } from "../feedback/partial-json.ts";
import type { ProductionAnswer } from "./ProductionField.tsx";
import { nameOf, productionObjective } from "./exercise.ts";

const t = messages.production;
const tf = messages.feedback;
const RUBRIC_VERSION = "production-v1";
const CRITERIA = ["exactitude", "naturel", "registre"] as const;
type CriterionKey = (typeof CRITERIA)[number];

type Status =
  | { kind: "evaluating"; preview: string }
  | { kind: "done"; evaluation: ProductionEvaluation }
  | { kind: "failed"; message: string }
  | { kind: "offline" };

export interface ProductionFeedbackProps {
  item: ProductionItem;
  register: ProductionRegister;
  answer: ProductionAnswer;
  /** Whether the item is acquired, as stored now. */
  acquired: boolean;
  client: Pick<ApiClient, "evaluate">;
  store: Pick<Store, "addAttempt" | "updateAttempt">;
  /** Called once with the app's verdict on the validated evaluation (ADR 0010). */
  onEvaluated: (valid: boolean, at: Date) => void;
  onNext: () => void;
  nextLabel?: string | undefined;
  /** The topic of the sentence, in a notion's path. */
  topic?: string | undefined;
  gate?: CorrectionGate | undefined;
}

/** F-60, F-61: stored at once, evaluated while the learner may rate it, then shown. */
export function ProductionFeedback({
  item,
  register,
  answer,
  acquired,
  client,
  store,
  onEvaluated,
  onNext,
  nextLabel,
  topic,
  gate,
}: ProductionFeedbackProps) {
  const online = useOnline();
  const [status, setStatus] = useState<Status>(() =>
    online ? { kind: "evaluating", preview: "" } : { kind: "offline" },
  );
  const [rating, setRating] = useState(true);
  const [selfScores, setSelfScores] = useState<Partial<Record<CriterionKey, number>>>({});
  const [selfEvaluation, setSelfEvaluation] = useState<ProductionSelfEvaluation | null>(null);
  /** Id of the stored attempt; null if storing failed (the exercise goes on without it). */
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
    attemptId.current = store.addAttempt(newAttempt(item, register, answer, topic)).then(
      (attempt) => attempt.id,
      (error: unknown) => {
        console.error("Could not store the attempt", error);
        return null;
      },
    );
    if (status.kind !== "evaluating") return;
    let preview = "";
    client
      .evaluate(evaluateRequest(item, register, answer, topic), {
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
            setStatus({ kind: "failed", message: tf.failed });
            return;
          }
          setStatus({ kind: "done", evaluation });
          saveToAttempt({ evaluation, promptVersion, rubricVersion, model });
          onEvaluated(isValidProduction(scoresOf(evaluation)), new Date());
        },
        (error: unknown) => {
          setStatus({ kind: "failed", message: evaluationFailureMessage(error) });
        },
      );
    // Runs once per mounted answer; the screen remounts this component for the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submitSelfEvaluation() {
    const { exactitude, naturel, registre } = selfScores;
    if (exactitude === undefined || naturel === undefined || registre === undefined) return;
    const value: ProductionSelfEvaluation = {
      rubricVersion: RUBRIC_VERSION,
      scores: { exactitude, naturel, registre },
    };
    setSelfEvaluation(value);
    setRating(false);
    saveToAttempt({ selfEvaluation: value });
  }

  useStartAtTop(rating);

  const said = (
    <>
      {answer.recording && <Replay recording={answer.recording} />}
      <p>
        <span className="label">{t.yourSentence} : </span>
        {answer.answerText}
      </p>
    </>
  );

  if (rating) {
    return (
      <>
        {said}
        <SelfRating
          criteria={CRITERIA}
          scores={selfScores}
          onChange={(key, score) => {
            setSelfScores((current) => ({ ...current, [key]: score }));
          }}
          onSubmit={submitSelfEvaluation}
          onSkip={() => {
            setRating(false);
          }}
        />
      </>
    );
  }

  return (
    <>
      <EvaluationView
        status={status}
        selfEvaluation={selfEvaluation}
        name={nameOf(item)}
        acquired={acquired}
        said={said}
      />
      {status.kind === "done" && (
        <DisputeButton
          onChange={(disputed) => {
            saveToAttempt({ disputed });
          }}
        />
      )}
      <div className="foot">
        {gate && (status.kind === "failed" || status.kind === "offline") ? (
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
            {nextLabel ?? t.another}
          </button>
        )}
      </div>
    </>
  );
}

function EvaluationView({
  status,
  selfEvaluation,
  name,
  acquired,
  said,
}: {
  status: Status;
  selfEvaluation: ProductionSelfEvaluation | null;
  name: string;
  acquired: boolean;
  /** The sentence, shown between the verdict and the grades. */
  said: ReactNode;
}) {
  if (status.kind === "offline" || status.kind === "failed") {
    return (
      <>
        <p role={status.kind === "offline" ? "status" : "alert"} className="notice">
          {status.kind === "offline" ? tf.offline : status.message}
        </p>
        {said}
      </>
    );
  }

  const evaluation: Partial<ProductionEvaluation> =
    status.kind === "done" ? status.evaluation : preview(status.preview);

  return (
    <div aria-busy={status.kind === "evaluating"}>
      {status.kind === "evaluating" && (
        <p role="status" className="status loading">
          {tf.evaluating}
        </p>
      )}
      {status.kind === "done" && (
        <div className="tip">
          <p role="status">
            {isValidProduction(scoresOf(status.evaluation))
              ? `${t.valid} ${acquired ? t.acquired(name) : t.towardsAcquired}`
              : t.invalid}
          </p>
        </div>
      )}
      {/* The app drops a correction for a right use, so only the validated one is shown. */}
      {status.kind === "done" && status.evaluation.correction !== null && (
        <>
          <h2>{t.correction}</h2>
          <p>{status.evaluation.correction}</p>
        </>
      )}
      {said}
      <CriteriaList<CriterionKey>
        criteria={evaluation.criteria ?? {}}
        self={selfEvaluation?.scores}
      />
      {typeof evaluation.betterExample === "string" && (
        <>
          <h2>{t.betterExample}</h2>
          <p>{evaluation.betterExample}</p>
        </>
      )}
      {status.kind === "done" && status.evaluation.privacyFlag && (
        <p className="notice">{tf.privacyFlag}</p>
      )}
    </div>
  );
}

function scoresOf({ criteria }: ProductionEvaluation) {
  return {
    exactitude: criteria.exactitude.score,
    naturel: criteria.naturel.score,
    registre: criteria.registre.score,
  };
}

/** What the streamed text shows so far; any shape is possible until "done". */
function preview(text: string): Partial<ProductionEvaluation> {
  const value = parsePartialJson(text);
  return typeof value === "object" && value !== null ? value : {};
}

export function newAttempt(
  item: ProductionItem,
  register: ProductionRegister,
  answer: ProductionAnswer,
  topic: string | undefined,
): NewAttempt {
  return {
    sessionId: null,
    exerciseType: "production",
    itemIds: [item.id],
    prompt: {
      situation: "",
      instruction:
        topic === undefined
          ? productionObjective(item, register)
          : `${productionObjective(item, register)}\n${messages.notion.topic} : ${topic}`,
      constraints: [`register:${register}`],
    },
    answerMode: answer.answerMode,
    answerText: answer.answerText,
    transcript: answer.transcript,
    metrics: { latencyMs: null, wordsPerMinute: answer.wordsPerMinute },
    evaluation: null,
    selfEvaluation: null,
    disputed: false,
    promptVersion: null,
    rubricVersion: null,
    model: null,
  };
}

export function evaluateRequest(
  item: ProductionItem,
  register: ProductionRegister,
  answer: ProductionAnswer,
  topic?: string,
): ProductionEvaluateRequest {
  return {
    exerciseType: "production",
    rubricVersion: RUBRIC_VERSION,
    item: productionItemCard(item),
    register,
    ...(topic === undefined ? {} : { topic }),
    answer: answer.answerText,
  };
}

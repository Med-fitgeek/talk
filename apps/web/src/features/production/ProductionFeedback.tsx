import { type ProductionItem, isValidProduction } from "@talk/engine";
import type {
  AttemptUpdate,
  NewAttempt,
  ProductionEvaluateRequest,
  ProductionEvaluation,
  ProductionRegister,
  ProductionSelfEvaluation,
} from "@talk/shared";
import { useEffect, useRef, useState } from "react";

import type { ApiClient } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { CriteriaList, SelfRating } from "../feedback/criteria.tsx";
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
    attemptId.current = store.addAttempt(newAttempt(item, register, answer)).then(
      (attempt) => attempt.id,
      (error: unknown) => {
        console.error("Could not store the attempt", error);
        return null;
      },
    );
    if (status.kind !== "evaluating") return;
    let preview = "";
    client
      .evaluate(evaluateRequest(item, register, answer), {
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

  return (
    <>
      <p>
        <span className="label">{t.yourSentence} : </span>
        {answer.answerText}
      </p>
      {rating ? (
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
      ) : (
        <>
          <EvaluationView
            status={status}
            selfEvaluation={selfEvaluation}
            name={nameOf(item)}
            acquired={acquired}
          />
          <button type="button" className="button" onClick={onNext}>
            {t.another}
          </button>
        </>
      )}
    </>
  );
}

function EvaluationView({
  status,
  selfEvaluation,
  name,
  acquired,
}: {
  status: Status;
  selfEvaluation: ProductionSelfEvaluation | null;
  name: string;
  acquired: boolean;
}) {
  if (status.kind === "offline") return <p role="status">{tf.offline}</p>;
  if (status.kind === "failed") return <p role="alert">{status.message}</p>;

  const evaluation: Partial<ProductionEvaluation> =
    status.kind === "done" ? status.evaluation : preview(status.preview);

  return (
    <div aria-busy={status.kind === "evaluating"}>
      <CriteriaList<CriterionKey>
        criteria={evaluation.criteria ?? {}}
        self={selfEvaluation?.scores}
      />
      {status.kind === "evaluating" && (
        <p role="status" className="status">
          {tf.evaluating}
        </p>
      )}
      {/* The app drops a correction for a right use, so only the validated one is shown. */}
      {status.kind === "done" && status.evaluation.correction !== null && (
        <>
          <h3>{t.correction}</h3>
          <p>{status.evaluation.correction}</p>
        </>
      )}
      {typeof evaluation.betterExample === "string" && (
        <>
          <h3>{t.betterExample}</h3>
          <p>{evaluation.betterExample}</p>
        </>
      )}
      {status.kind === "done" && (
        <p role="status">
          {isValidProduction(scoresOf(status.evaluation))
            ? `${t.valid} ${acquired ? t.acquired(name) : t.towardsAcquired}`
            : t.invalid}
        </p>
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

function newAttempt(
  item: ProductionItem,
  register: ProductionRegister,
  answer: ProductionAnswer,
): NewAttempt {
  return {
    sessionId: null,
    exerciseType: "production",
    itemIds: [item.id],
    prompt: {
      situation: "",
      instruction: productionObjective(item, register),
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

function evaluateRequest(
  item: ProductionItem,
  register: ProductionRegister,
  answer: ProductionAnswer,
): ProductionEvaluateRequest {
  const card: ProductionEvaluateRequest["item"] =
    item.kind === "word"
      ? {
          kind: item.kind,
          id: item.id,
          form: item.form,
          partOfSpeech: item.partOfSpeech,
          definition: item.definition,
          register: item.register,
          nuances: item.nuances,
          examples: item.examples,
          commonMistakes: item.commonMistakes,
        }
      : {
          kind: item.kind,
          id: item.id,
          name: item.name,
          definition: item.definition,
          effect: item.effect,
          conversationExamples: item.conversationExamples,
          confusions: item.confusions,
        };
  return {
    exerciseType: "production",
    rubricVersion: RUBRIC_VERSION,
    item: card,
    register,
    answer: answer.answerText,
  };
}

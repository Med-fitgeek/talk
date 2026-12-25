import { isValidFrameworkProduction, speakingTime } from "@talk/engine";
import {
  type AttemptUpdate,
  MAX_TALK_LENGTH,
  type NewAttempt,
  type StructurationEvaluateRequest,
  type StructurationEvaluation,
  type StructurationSelfEvaluation,
} from "@talk/shared";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { useStartAtTop } from "../exercise/useStartAtTop.ts";
import type { ApiClient } from "../../api/client.ts";
import { Replay } from "../exercise/Replay.tsx";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { CriteriaList, SelfRating } from "../feedback/criteria.tsx";
import { DisputeButton } from "../feedback/DisputeButton.tsx";
import { evaluationFailureMessage } from "../feedback/failure.ts";
import { parsePartialJson } from "../feedback/partial-json.ts";
import { TALK_CRITERIA, type TalkCriterion, talkGrades } from "./grades.ts";
import type { Talk, TalkAnswer } from "./TimedTalk.tsx";

const t = messages.speaking;
const tf = messages.feedback;
const RUBRIC_VERSION = "structuration-v1";

type Status =
  | { kind: "evaluating"; preview: string }
  | { kind: "done"; evaluation: StructurationEvaluation }
  | { kind: "failed"; message: string }
  | { kind: "offline" };

export interface TalkFeedbackProps {
  talk: Talk;
  answer: TalkAnswer;
  /** Whether the framework is acquired, as stored now. */
  acquired: boolean;
  client: Pick<ApiClient, "evaluate">;
  store: Pick<Store, "addAttempt" | "updateAttempt">;
  /** Called once with the validated evaluation: the framework production and the 30 s rule. */
  onEvaluated: (evaluation: StructurationEvaluation, at: Date) => void;
  onNext: () => void;
  nextLabel?: string | undefined;
}

/** F-60, F-61: stored at once, evaluated while the learner may rate it, then shown. */
export function TalkFeedback({
  talk,
  answer,
  acquired,
  client,
  store,
  onEvaluated,
  onNext,
  nextLabel,
}: TalkFeedbackProps) {
  const online = useOnline();
  const [status, setStatus] = useState<Status>(() =>
    online ? { kind: "evaluating", preview: "" } : { kind: "offline" },
  );
  const [saved, setSaved] = useState<boolean | null>(null);
  const [rating, setRating] = useState(true);
  const [selfScores, setSelfScores] = useState<Partial<Record<TalkCriterion, number>>>({});
  const [selfEvaluation, setSelfEvaluation] = useState<StructurationSelfEvaluation | null>(null);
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
    const talkAt = new Date();
    attemptId.current = store.addAttempt(newAttempt(talk, answer)).then(
      (attempt) => {
        setSaved(true);
        return attempt.id;
      },
      (error: unknown) => {
        console.error("Could not store the attempt", error);
        setSaved(false);
        return null;
      },
    );
    if (status.kind !== "evaluating") return;
    let preview = "";
    client
      .evaluate(evaluateRequest(talk, answer), {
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
          onEvaluated(evaluation, talkAt);
        },
        (error: unknown) => {
          setStatus({ kind: "failed", message: evaluationFailureMessage(error) });
        },
      );
    // Runs once per mounted answer; the screen remounts this component for the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submitSelfEvaluation() {
    const { cadre, clarte, appuis, concision, enchainements } = selfScores;
    if (
      cadre === undefined ||
      clarte === undefined ||
      appuis === undefined ||
      concision === undefined ||
      enchainements === undefined
    ) {
      return;
    }
    const value: StructurationSelfEvaluation = {
      rubricVersion: RUBRIC_VERSION,
      scores: { cadre, clarte, appuis, concision, enchainements },
    };
    setSelfEvaluation(value);
    setRating(false);
    saveToAttempt({ selfEvaluation: value });
  }

  useStartAtTop(rating);

  const said = (
    <>
      {answer.recording && <Replay recording={answer.recording} />}
      <Measures answer={answer} />
      <p>
        <span className="label">{t.yourTalk} : </span>
        {answer.answerText}
      </p>
    </>
  );
  const kept = saved !== null && <p className="hint">{saved ? t.saved : t.saveFailed}</p>;

  if (rating) {
    return (
      <>
        {kept}
        {said}
        <SelfRating
          criteria={TALK_CRITERIA}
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
        talk={talk}
        answer={answer}
        acquired={acquired}
        said={said}
      />
      {kept}
      {status.kind === "done" && (
        <DisputeButton
          onChange={(disputed) => {
            saveToAttempt({ disputed });
          }}
        />
      )}
      <div className="foot">
        <button type="button" className="button" onClick={onNext}>
          {nextLabel ?? t.again}
        </button>
      </div>
    </>
  );
}

function EvaluationView({
  status,
  selfEvaluation,
  talk: { framework },
  answer,
  acquired,
  said,
}: {
  /** The answer and its measures, shown between the advice and the grades. */
  said: ReactNode;
  status: Status;
  selfEvaluation: StructurationSelfEvaluation | null;
  talk: Talk;
  answer: TalkAnswer;
  acquired: boolean;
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

  const evaluation: Partial<StructurationEvaluation> =
    status.kind === "done" ? status.evaluation : preview(status.preview);
  const { breakdown } = evaluation;
  const done = status.kind === "done" ? status.evaluation : null;

  return (
    <div aria-busy={status.kind === "evaluating"}>
      {status.kind === "evaluating" && (
        <p role="status" className="status loading">
          {tf.evaluating}
        </p>
      )}
      {typeof evaluation.improvement === "string" && (
        <div className="tip">
          <h2>{tf.improvement}</h2>
          <p>{evaluation.improvement}</p>
        </div>
      )}
      {said}
      {/* Grades only once complete: the time cap needs them all. */}
      {done && (
        <CriteriaList<TalkCriterion>
          criteria={shownCriteria(done, answer)}
          self={selfEvaluation?.scores}
        />
      )}
      {breakdown && (
        <details>
          <summary>{t.breakdown(framework.name)}</summary>
          <dl className="breakdown">
            {framework.steps.map(({ key, label }) => {
              const part = breakdown[key];
              // A step not streamed yet shows nothing; null means the answer lacks it.
              return part === undefined ? null : (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{part === null ? t.missingStep : `« ${part} »`}</dd>
                </div>
              );
            })}
          </dl>
        </details>
      )}
      {typeof evaluation.restructured === "string" && (
        <details>
          <summary>{t.restructured}</summary>
          <p>{evaluation.restructured}</p>
        </details>
      )}
      {done && (
        <p role="status">
          {isValidFrameworkProduction(talkGrades(done, answer))
            ? `${t.followed(framework.name)} ${acquired ? t.acquired : t.towardsAcquired}`
            : t.notFollowed(framework.name)}
        </p>
      )}
      {done?.privacyFlag && <p className="notice">{tf.privacyFlag}</p>}
    </div>
  );
}

/** The five criteria as shown: concision with the app's cap, said when it lowered the grade. */
function shownCriteria(evaluation: StructurationEvaluation, answer: TalkAnswer) {
  const { score, justification } = evaluation.concision;
  const capped = talkGrades(evaluation, answer).concision;
  const { cadre, clarte, appuis, enchainements } = evaluation.criteria;
  const concision = {
    score: capped,
    justification: capped < score ? `${justification} ${t.capped(capped)}` : justification,
  };
  return { cadre, clarte, appuis, concision, enchainements };
}

function Measures({ answer }: { answer: TalkAnswer }) {
  const { durationMs, targetMs, cutAtLimit, latencyMs, wordsPerMinute } = answer.metrics;
  const m = messages.flashDrill;
  return (
    <dl className="measures">
      <dt>{t.duration}</dt>
      <dd>
        {t.durationValue(Math.round(durationMs / 1000), Math.round(targetMs / 1000))}
        {cutAtLimit && `, ${t.cut}`}
      </dd>
      <dt>{m.latency}</dt>
      <dd>{latencyMs === null ? m.unmeasured : m.latencyValue(latencyMs)}</dd>
      {answer.answerMode === "voice" && (
        <>
          <dt>{m.rate}</dt>
          <dd>{wordsPerMinute === null ? m.unmeasured : m.rateValue(wordsPerMinute)}</dd>
        </>
      )}
    </dl>
  );
}

/** What the streamed text shows so far; any shape is possible until "done". */
function preview(text: string): Partial<StructurationEvaluation> {
  const value = parsePartialJson(text);
  return typeof value === "object" && value !== null ? value : {};
}

export function newAttempt({ framework, topic }: Talk, answer: TalkAnswer): NewAttempt {
  const { targetMs } = answer.metrics;
  const seconds = Math.round(targetMs / 1000);
  return {
    sessionId: null,
    exerciseType: "speaking",
    itemIds: [topic.id, framework.id],
    prompt: {
      situation: topic.question,
      instruction: t.objective(framework.name, answer.answerMode, seconds),
      constraints: [
        t.constraintFramework(framework.name),
        answer.answerMode === "voice"
          ? t.constraintVoice(seconds, speakingTime("voice", targetMs).stopMs / 1000)
          : t.constraintText,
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

export function evaluateRequest(
  { framework: { id, name, steps }, topic }: Talk,
  { answerMode, answerText, metrics: { durationMs, targetMs } }: TalkAnswer,
): StructurationEvaluateRequest {
  return {
    exerciseType: "speaking",
    rubricVersion: RUBRIC_VERSION,
    framework: { id, name, steps },
    topic: { id: topic.id, question: topic.question },
    answerMode,
    answer: answerText.slice(0, MAX_TALK_LENGTH),
    metrics: { durationMs, targetMs },
  };
}

import { pickTopic, presentedFramework, type ReviewState, speakingTime } from "@talk/engine";
import type { AnswerMode, CorpusEntry } from "@talk/shared";
import { useEffect, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import type { Framework } from "../catalogue/FrameworkSheet.tsx";
import { type Talk, type TalkAnswer, TimedTalk, type Topic } from "./TimedTalk.tsx";

const t = messages.speaking;

export interface SpeakingScreenProps {
  corpus: readonly CorpusEntry[];
  /** Unlocked frameworks, by level then order (frameworkCatalogue). */
  frameworks: readonly Framework[];
  states: readonly ReviewState[];
  /** The learner's current structuration level. */
  level: number;
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  /** Where talks are kept (F-03). */
  store: Pick<Store, "addAttempt" | "listAttempts">;
  client?: Pick<ApiClient, "transcribe">;
  random?: () => number;
  /** Monotonic clock in ms; injected by tests. */
  now?: () => number;
}

type Outcome = { kind: "saved"; answer: TalkAnswer } | { kind: "empty" } | { kind: "failed" };

/** T3.2a, F-31: one topic, the framework imposed, a chrono, an oral or written answer. */
export function SpeakingScreen({
  corpus,
  frameworks,
  states,
  level,
  answerMode,
  onAnswerModeChange,
  store,
  client = api,
  random = Math.random,
  now,
}: SpeakingScreenProps) {
  const framework = presentedFramework(frameworks, states);
  /** Topics of past talks, most recent first; null until read. */
  const [recent, setRecent] = useState<string[] | null>(null);
  // The topic is drawn for the round, and only shown once the chrono starts.
  const [draw, setDraw] = useState<{ topic: Topic | null; round: number } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    void store
      .listAttempts()
      // Without the history, a topic is still drawn: at worst a recent one.
      .catch(() => [])
      .then((attempts) => {
        const used = attempts
          .filter((attempt) => attempt.exerciseType === "speaking")
          .flatMap((attempt) => attempt.itemIds.filter((id) => id.startsWith("topic.")));
        setRecent(used);
        setDraw({ topic: pickTopic({ corpus, level, recentTopicIds: used, random }), round: 0 });
      });
    // Read once: later talks are added to the list as they are saved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, level]);

  if (frameworks.length === 0) return null;

  function save(talk: Talk, answer: TalkAnswer) {
    if (answer.answerText === "") {
      setOutcome({ kind: "empty" });
      return;
    }
    store.addAttempt(newAttempt(talk, answer)).then(
      () => {
        setRecent((ids) => [talk.topic.id, ...(ids ?? [])]);
        setOutcome({ kind: "saved", answer });
      },
      () => {
        setOutcome({ kind: "failed" });
      },
    );
  }

  function next() {
    setOutcome(null);
    setDraw((current) => ({
      topic: pickTopic({ corpus, level, recentTopicIds: recent ?? [], random }),
      round: (current?.round ?? 0) + 1,
    }));
  }

  const message = (text: string) => (
    <section className="card" aria-labelledby="speaking-title">
      <h2 id="speaking-title">{t.title}</h2>
      <p className="hint">{text}</p>
    </section>
  );

  if (!framework) return message(t.locked(frameworks[0]?.name ?? ""));
  if (!draw) return null;

  if (outcome) {
    return (
      <section className="card" aria-labelledby="speaking-title">
        <h2 id="speaking-title">{t.title}</h2>
        {outcome.kind === "saved" ? (
          <>
            <p role="status">{t.saved}</p>
            <Measures answer={outcome.answer} />
          </>
        ) : (
          <p role="status">{outcome.kind === "empty" ? t.nothing : t.saveFailed}</p>
        )}
        <button type="button" className="button" onClick={next}>
          {t.again}
        </button>
      </section>
    );
  }

  if (!draw.topic) return message(t.noTopic);
  const talk = { framework, topic: draw.topic };
  return (
    <TimedTalk
      key={draw.round}
      talk={talk}
      answerMode={answerMode}
      onAnswerModeChange={onAnswerModeChange}
      onAnswered={(answer) => {
        save(talk, answer);
      }}
      onAbandon={next}
      client={client}
      {...(now ? { now } : {})}
    />
  );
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

function newAttempt({ framework, topic }: Talk, answer: TalkAnswer) {
  const { targetMs } = speakingTime(answer.answerMode);
  return {
    sessionId: null,
    exerciseType: "speaking" as const,
    itemIds: [topic.id, framework.id],
    prompt: {
      situation: topic.question,
      instruction: t.objective(framework.name, answer.answerMode),
      constraints: [
        t.constraintFramework(framework.name),
        targetMs === speakingTime("voice").targetMs ? t.constraintVoice : t.constraintText,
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

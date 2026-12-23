import {
  FRAMEWORK_STEPS,
  isValidFrameworkProduction,
  pickTopic,
  presentedFramework,
  type ReviewState,
  spokenTargetMs,
} from "@talk/engine";
import type { AnswerMode, CorpusEntry } from "@talk/shared";
import { useEffect, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { StateView } from "../exercise/StateView.tsx";
import type { Framework } from "../catalogue/FrameworkSheet.tsx";
import { type PastTalk, pastTalk, pastTalks, talkGrades } from "./grades.ts";
import { TalkFeedback } from "./TalkFeedback.tsx";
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
  store: Pick<Store, "addAttempt" | "listAttempts" | "updateAttempt">;
  client?: Pick<ApiClient, "transcribe" | "evaluate">;
  /** Takes over after the feedback: the daily session decides what comes next. */
  onNext?: () => void;
  nextLabel?: string;
  /** Called once per evaluated talk with whether the framework was followed (ADR 0010). */
  onProduction: (itemId: string, cardType: string, valid: boolean, at: Date) => void;
  random?: () => number;
  /** Monotonic clock in ms; injected by tests. */
  now?: () => number;
}

type Outcome = { kind: "answered"; talk: Talk; answer: TalkAnswer } | { kind: "empty" };

/** F-31: one topic, the framework imposed, a chrono, an oral or written answer, then feedback. */
export function SpeakingScreen({
  corpus,
  frameworks,
  states,
  level,
  answerMode,
  onAnswerModeChange,
  store,
  client = api,
  onProduction,
  onNext,
  nextLabel,
  random = Math.random,
  now,
}: SpeakingScreenProps) {
  const framework = presentedFramework(frameworks, states);
  /** Topics of past talks, most recent first; null until read. */
  const [recent, setRecent] = useState<string[] | null>(null);
  /** Evaluated talks, most recent first: they set the time aimed at. */
  const [history, setHistory] = useState<PastTalk[]>([]);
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
        setHistory(pastTalks(attempts));
        setDraw({ topic: pickTopic({ corpus, level, recentTopicIds: used, random }), round: 0 });
      });
    // Read once: later talks are added to the list as they are saved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, level]);

  if (frameworks.length === 0) return null;

  function answered(talk: Talk, answer: TalkAnswer) {
    if (answer.answerText === "") {
      setOutcome({ kind: "empty" });
      return;
    }
    setRecent((ids) => [talk.topic.id, ...(ids ?? [])]);
    setOutcome({ kind: "answered", talk, answer });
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
      <h1 id="speaking-title">{t.title}</h1>
      <StateView icon="empty" message={text} />
    </section>
  );

  if (!framework) return message(t.locked(frameworks[0]?.name ?? ""));
  if (!draw) return null;

  if (outcome) {
    return (
      <section className="card" aria-labelledby="speaking-title">
        <h1 id="speaking-title">{t.title}</h1>
        {outcome.kind === "answered" ? (
          <TalkFeedback
            talk={outcome.talk}
            answer={outcome.answer}
            acquired={states.some(
              (state) =>
                state.itemId === outcome.talk.framework.id &&
                state.cardType === FRAMEWORK_STEPS &&
                state.status === "acquired",
            )}
            client={client}
            store={store}
            onEvaluated={(evaluation, at) => {
              const { talk, answer } = outcome;
              setHistory((talks) => [pastTalk(evaluation, answer), ...talks]);
              const valid = isValidFrameworkProduction(talkGrades(evaluation, answer));
              onProduction(talk.framework.id, FRAMEWORK_STEPS, valid, at);
            }}
            onNext={onNext ?? next}
            nextLabel={nextLabel}
          />
        ) : (
          <div role="status">
            <StateView icon="empty" message={t.nothing}>
              <button type="button" className="button" onClick={next}>
                {t.again}
              </button>
            </StateView>
          </div>
        )}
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
        answered(talk, answer);
      }}
      onAbandon={next}
      client={client}
      spokenMs={spokenTargetMs(history)}
      {...(now ? { now } : {})}
    />
  );
}

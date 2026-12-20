import { type FlashDrill as Drill, pickFlashDrill } from "@talk/engine";
import type { AnswerMode, CorpusEntry } from "@talk/shared";
import { useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { Feedback } from "../feedback/Feedback.tsx";
import { type DrillAnswer, FlashDrill } from "./FlashDrill.tsx";

const t = messages.flashDrill;
/** Scenarios kept out of the next draws, to avoid repeats within a sitting. */
const RECENT_LIMIT = 10;

export interface DrillScreenProps {
  corpus: readonly CorpusEntry[];
  level: number;
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  /** Where attempts are kept (F-03). */
  store: Pick<Store, "addAttempt" | "updateAttempt">;
  client?: Pick<ApiClient, "transcribe" | "evaluate">;
  random?: () => number;
  now?: () => number;
}

/** Runs flash drills one after the other: drill, then feedback (F-20, F-60). */
export function DrillScreen({
  corpus,
  level,
  answerMode,
  onAnswerModeChange,
  store,
  client = api,
  random = Math.random,
  now,
}: DrillScreenProps) {
  const [recent, setRecent] = useState<string[]>([]);
  const [drill, setDrill] = useState<Drill | null>(() =>
    pickFlashDrill({ corpus, level, recentScenarioIds: [], random }),
  );
  const [answer, setAnswer] = useState<DrillAnswer | null>(null);
  const [round, setRound] = useState(0);

  function next() {
    const nextRecent = drill ? [drill.scenario.id, ...recent].slice(0, RECENT_LIMIT) : recent;
    setRecent(nextRecent);
    setDrill(pickFlashDrill({ corpus, level, recentScenarioIds: nextRecent, random }));
    setAnswer(null);
    setRound((n) => n + 1);
  }

  if (!drill) {
    return (
      <section className="card">
        <h2>{t.title}</h2>
        <p>{t.noScenario}</p>
      </section>
    );
  }

  if (answer) {
    return (
      <Feedback
        key={round}
        drill={drill}
        answer={answer}
        client={client}
        store={store}
        onNext={next}
      />
    );
  }

  return (
    <FlashDrill
      key={round}
      drill={drill}
      answerMode={answerMode}
      onAnswerModeChange={onAnswerModeChange}
      onAnswered={setAnswer}
      onSkip={next}
      client={client}
      {...(now ? { now } : {})}
    />
  );
}

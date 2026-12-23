import { type FlashDrill as Drill, isValidTechniqueProduction, pickFlashDrill } from "@talk/engine";
import type { AnswerMode, CorpusEntry, EscalierEntry } from "@talk/shared";
import { useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { StateView } from "../exercise/StateView.tsx";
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
  /** Techniques recognized in review, which drills may impose (F-22, ADR 0010). */
  imposableTechniqueIds?: readonly string[];
  /** Techniques their framework opened, whatever the level (F-32). */
  unlockedTechniqueIds?: ReadonlySet<string>;
  /** ADR 0010 rule 3: an imposed technique was used, validly or not. */
  onTechniqueProduction?: (techniqueId: string, valid: boolean, at: Date) => void;
  /** Where attempts are kept (F-03). */
  store: Pick<Store, "addAttempt" | "updateAttempt">;
  client?: Pick<ApiClient, "transcribe" | "evaluate">;
  /** Scenarios already used, most recent first. */
  initialRecent?: readonly string[];
  /** Takes over from the next drill: the daily session decides what comes next. */
  onNext?: () => void;
  nextLabel?: string;
  /** The "drill à technique imposée": every drill imposes one. */
  imposeTechnique?: boolean;
  /** The notebook's entries, whose variants join the draw (F-23). */
  notebook?: readonly EscalierEntry[];
  random?: () => number;
  now?: () => number;
}

/** Runs flash drills one after the other: drill, then feedback (F-20, F-60). */
export function DrillScreen({
  corpus,
  level,
  answerMode,
  onAnswerModeChange,
  imposableTechniqueIds = [],
  unlockedTechniqueIds,
  onTechniqueProduction,
  store,
  client = api,
  initialRecent = [],
  onNext,
  nextLabel,
  imposeTechnique = false,
  notebook = [],
  random = Math.random,
  now,
}: DrillScreenProps) {
  const [recent, setRecent] = useState<string[]>(() => [...initialRecent]);
  const pick = (recentScenarioIds: readonly string[]) =>
    pickFlashDrill({
      corpus,
      level,
      recentScenarioIds,
      imposableTechniqueIds,
      imposeTechnique,
      notebook,
      now: new Date(),
      ...(unlockedTechniqueIds ? { unlockedTechniqueIds } : {}),
      random,
    });
  const [drill, setDrill] = useState<Drill | null>(() => pick(initialRecent));
  const [answer, setAnswer] = useState<DrillAnswer | null>(null);
  const [round, setRound] = useState(0);

  function next() {
    if (onNext) {
      onNext();
      return;
    }
    const nextRecent = drill ? [drill.scenario.id, ...recent].slice(0, RECENT_LIMIT) : recent;
    setRecent(nextRecent);
    setDrill(pick(nextRecent));
    setAnswer(null);
    setRound((n) => n + 1);
  }

  if (!drill) {
    return (
      <section className="card">
        <h1>{t.title}</h1>
        <StateView
          icon="empty"
          message={
            imposeTechnique && imposableTechniqueIds.length === 0 ? t.noImposed : t.noScenario
          }
        />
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
        nextLabel={nextLabel}
        onEvaluated={(evaluation, at) => {
          const techniqueId = drill.imposedTechniqueId;
          if (!techniqueId) return;
          const valid = isValidTechniqueProduction({
            pertinence: evaluation.criteria.pertinence.score,
            ...(evaluation.criteria.technique
              ? { technique: evaluation.criteria.technique.score }
              : {}),
          });
          onTechniqueProduction?.(techniqueId, valid, at);
        }}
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

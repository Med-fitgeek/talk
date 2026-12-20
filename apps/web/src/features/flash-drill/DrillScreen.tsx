import { type FlashDrill as Drill, pickFlashDrill } from "@talk/engine";
import type { AnswerMode, CorpusEntry } from "@talk/shared";
import { useState } from "react";

import type { ApiClient } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { type DrillAnswer, FlashDrill } from "./FlashDrill.tsx";

const t = messages.flashDrill;
/** Scenarios kept out of the next draws, to avoid repeats within a sitting. */
const RECENT_LIMIT = 10;

export interface DrillScreenProps {
  corpus: readonly CorpusEntry[];
  level: number;
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  client?: Pick<ApiClient, "transcribe">;
  random?: () => number;
  now?: () => number;
}

/** Runs flash drills one after the other. The feedback screen (T1.6) will replace the result. */
export function DrillScreen({
  corpus,
  level,
  answerMode,
  onAnswerModeChange,
  client,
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
      <section className="card" aria-labelledby="drill-result-title">
        <h2 id="drill-result-title">{t.resultTitle}</h2>
        <blockquote className="their-line">{drill.scenario.theirLine}</blockquote>
        {answer.answerText === "" ? (
          <p>{t.noAnswer}</p>
        ) : (
          <p>
            <span className="label">{t.answerLabel} : </span>
            {answer.answerText}
          </p>
        )}
        <dl className="metrics">
          <dt>{t.latency}</dt>
          <dd>
            {answer.metrics.latencyMs === null
              ? t.unmeasured
              : t.latencyValue(answer.metrics.latencyMs)}
          </dd>
          {answer.answerMode === "voice" && (
            <>
              <dt>{t.rate}</dt>
              <dd>
                {answer.metrics.wordsPerMinute === null
                  ? t.unmeasured
                  : t.rateValue(answer.metrics.wordsPerMinute)}
              </dd>
            </>
          )}
        </dl>
        <button type="button" className="button" onClick={next}>
          {t.next}
        </button>
      </section>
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
      {...(client ? { client } : {})}
      {...(now ? { now } : {})}
    />
  );
}

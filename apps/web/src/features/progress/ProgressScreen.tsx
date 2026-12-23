// F-55 and F-56, from what is stored on the device only: everything works offline.
import { acquiredItems, CHRONO_CHANGE_DAY, weeklyProgress } from "@talk/engine";
import type {
  Assessment,
  Attempt,
  CorpusEntry,
  ReviewLogData,
  ReviewStateRecord,
  Session,
} from "@talk/shared";
import { useEffect, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { evaluateStored, productionOf } from "../feedback/stored-evaluation.ts";
import { debriefJoute } from "../joute/stored-joute.ts";
import { techniqueCatalogue } from "../reviews/review-states.ts";
import { Streak } from "../streak/Streak.tsx";
import { format } from "./formats.ts";
import { History } from "./History.tsx";
import { LevelCard } from "./LevelCard.tsx";
import { TestComparison } from "./TestComparison.tsx";
import { WeeklyChart } from "./WeeklyChart.tsx";

const t = messages.progress;

interface Data {
  attempts: Attempt[];
  logs: ReviewLogData[];
  sessions: Session[];
  states: ReviewStateRecord[];
  assessments: Assessment[];
}

export interface ProgressScreenProps {
  store: Pick<
    Store,
    | "listAttempts"
    | "listReviewLogs"
    | "listSessions"
    | "listAssessments"
    | "listReviewStates"
    | "updateAttempt"
  >;
  corpus: readonly CorpusEntry[];
  /** The learner's repartie level and opened techniques, for the model answers of a drill. */
  level?: number;
  /** When that level opened: only what was done since counts towards the next. */
  levelSince?: Date | undefined;
  unlockedTechniqueIds?: ReadonlySet<string>;
  /** An answer evaluated from the history counts as it would have at once (ADR 0010). */
  onProduction?: (itemId: string, cardType: string, valid: boolean, at: Date) => void;
  client?: Pick<ApiClient, "evaluate" | "joute">;
  now?: Date;
}

export function ProgressScreen({
  store,
  corpus,
  level = 1,
  levelSince,
  unlockedTechniqueIds = new Set(),
  onProduction,
  client = api,
  now = new Date(),
}: ProgressScreenProps) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<"curves" | "history">("curves");

  useEffect(() => {
    void Promise.all([
      store.listAttempts(),
      store.listReviewLogs(),
      store.listSessions(),
      store.listAssessments(),
      store.listReviewStates(),
    ])
      .then(([attempts, logs, sessions, assessments, states]) => {
        setData({ attempts, logs, sessions, assessments, states });
      })
      .catch((error: unknown) => {
        console.error("Could not read the progress", error);
        setFailed(true);
      });
  }, [store]);

  if (failed) return <p role="alert">{t.failed}</p>;
  if (!data) return null;

  function keep(updated: Attempt) {
    setData(
      (current) =>
        current && {
          ...current,
          attempts: current.attempts.map((a) => (a.id === updated.id ? updated : a)),
        },
    );
  }

  function dispute(attempt: Attempt, disputed: boolean) {
    void store
      .updateAttempt(attempt.id, { disputed })
      .then(keep)
      .catch((error: unknown) => {
        console.error("Could not update the attempt", error);
      });
  }

  async function evaluate(attempt: Attempt) {
    if (attempt.joute && data) {
      // A joute is debriefed whole, whichever of its turns asked.
      const known = techniqueCatalogue(corpus, level, unlockedTechniqueIds);
      const { changes } = await debriefJoute(
        corpus,
        data.attempts,
        attempt.joute.id,
        known,
        client,
      );
      for (const turn of changes) keep(await store.updateAttempt(turn.id, turn.changes));
      return;
    }
    const techniques = techniqueCatalogue(corpus, level, unlockedTechniqueIds);
    const changes = await evaluateStored(corpus, attempt, techniques, client);
    const updated = await store.updateAttempt(attempt.id, changes);
    keep(updated);
    const production = productionOf(updated);
    if (production) {
      const { itemId, cardType, valid } = production;
      onProduction?.(itemId, cardType, valid, updated.createdAt);
    }
  }

  return (
    <>
      <nav className="tabs" aria-label={t.title}>
        {(["curves", "history"] as const).map((target) => (
          <button
            key={target}
            type="button"
            className="tab"
            aria-current={tab === target ? "page" : undefined}
            onClick={() => {
              setTab(target);
            }}
          >
            {t.tabs[target]}
          </button>
        ))}
      </nav>
      {tab === "history" ? (
        <History attempts={data.attempts} onEvaluate={evaluate} onDispute={dispute} />
      ) : (
        <>
          <LevelCard
            corpus={corpus}
            level={level}
            since={levelSince}
            attempts={data.attempts}
            states={data.states}
          />
          <Curves data={data} now={now} />
        </>
      )}
    </>
  );
}

/** The measures that included the reading of the situation until that day (ADR 0014). */
const chronoChange = { day: CHRONO_CHANGE_DAY, note: t.chronoChange };

function Curves({ data, now }: { data: Data; now: Date }) {
  const progress = weeklyProgress({ ...data, now });
  const { weeks } = progress;
  const answers = [
    ...data.attempts.filter((a) => a.answerText !== "").map((a) => a.createdAt),
    ...data.logs.map((l) => l.reviewedAt),
  ];
  return (
    <>
      <section className="card" aria-labelledby="regularity-title">
        <h2 id="regularity-title">{t.regularity}</h2>
        <Streak answers={answers} now={now} />
        <WeeklyChart
          title={t.sessions}
          weeks={weeks}
          values={progress.sessions}
          format={format.count}
        />
      </section>
      <section className="card" aria-labelledby="repartie-title">
        <h2 id="repartie-title">{t.repartie}</h2>
        {(["pertinence", "ton", "concision", "effet", "rapidite"] as const).map((name) => (
          <WeeklyChart
            key={name}
            title={messages.feedback.criteria[name]}
            weeks={weeks}
            values={progress.repartie[name]}
            format={format.grade}
            max={3}
            {...(name === "rapidite" ? { change: chronoChange } : {})}
          />
        ))}
      </section>
      <section className="card" aria-labelledby="speech-title">
        <h2 id="speech-title">{t.speech}</h2>
        {(["voice", "text"] as const).map((mode) => (
          <WeeklyChart
            key={mode}
            title={t.latency[mode]}
            weeks={weeks}
            values={progress.latencyMs[mode]}
            format={format.delay}
            change={chronoChange}
          />
        ))}
        <WeeklyChart
          title={t.rate}
          weeks={weeks}
          values={progress.wordsPerMinute}
          format={format.rate}
        />
        <WeeklyChart
          title={t.structure}
          weeks={weeks}
          values={progress.structure}
          format={format.grade}
          max={3}
        />
      </section>
      <section className="card" aria-labelledby="memory-title">
        <h2 id="memory-title">{t.memory}</h2>
        <p>{t.acquired(acquiredItems(data.states))}</p>
        <WeeklyChart
          title={t.vocabulary}
          weeks={weeks}
          values={progress.activeVocabulary}
          format={format.count}
        />
        <WeeklyChart
          title={t.retention}
          weeks={weeks}
          values={progress.retention}
          format={format.share}
          max={1}
        />
        <WeeklyChart
          title={t.selfGap}
          weeks={weeks}
          values={progress.selfGap}
          format={format.points}
          max={3}
        />
      </section>
      <TestComparison assessments={data.assessments} />
    </>
  );
}

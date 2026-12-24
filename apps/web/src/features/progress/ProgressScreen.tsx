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
import { showWhole } from "../nav/show-whole.ts";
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

const MEASURES = [
  "sessions",
  "pertinence",
  "ton",
  "concision",
  "effet",
  "rapidite",
  "latencyVoice",
  "latencyText",
  "rate",
  "structure",
  "vocabulary",
  "retention",
  "selfGap",
] as const;
type Measure = (typeof MEASURES)[number];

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
  const [measure, setMeasure] = useState<Measure>("sessions");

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
    <div className="cascade">
      <h1 className="page-title">{t.title}</h1>
      <nav className="tabs segmented" aria-label={t.title}>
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
        <History
          attempts={data.attempts}
          corpus={corpus}
          now={now}
          onEvaluate={evaluate}
          onDispute={dispute}
        />
      ) : (
        <>
          <section className="card" aria-labelledby="regularity-title">
            <h2 id="regularity-title">{t.regularity}</h2>
            <Streak
              answers={[
                ...data.attempts.filter((a) => a.answerText !== "").map((a) => a.createdAt),
                ...data.logs.map((l) => l.reviewedAt),
              ]}
              now={now}
            />
          </section>
          <LevelCard
            corpus={corpus}
            level={level}
            since={levelSince}
            attempts={data.attempts}
            states={data.states}
          />
          <Curve data={data} now={now} measure={measure} onMeasure={setMeasure} />
          <TestComparison assessments={data.assessments} />
        </>
      )}
    </div>
  );
}

/** The measures that included the reading of the situation until that day (ADR 0014). */
const chronoChange = { day: CHRONO_CHANGE_DAY, note: t.chronoChange };

/** One measure at a time, chosen by its pill (ADR 0015). */
function Curve({
  data,
  now,
  measure,
  onMeasure,
}: {
  data: Data;
  now: Date;
  measure: Measure;
  onMeasure: (measure: Measure) => void;
}) {
  const progress = weeklyProgress({ ...data, now });
  const criterion = (name: keyof typeof progress.repartie) => ({
    title: messages.feedback.criteria[name],
    values: progress.repartie[name],
    format: format.grade,
    max: 3,
  });
  const latency = (mode: "voice" | "text") => ({
    title: t.latency[mode],
    values: progress.latencyMs[mode],
    format: format.delay,
    change: chronoChange,
  });
  const chart = {
    sessions: { title: t.sessions, values: progress.sessions, format: format.count },
    pertinence: criterion("pertinence"),
    ton: criterion("ton"),
    concision: criterion("concision"),
    effet: criterion("effet"),
    rapidite: { ...criterion("rapidite"), change: chronoChange },
    latencyVoice: latency("voice"),
    latencyText: latency("text"),
    rate: { title: t.rate, values: progress.wordsPerMinute, format: format.rate },
    structure: { title: t.structure, values: progress.structure, format: format.grade, max: 3 },
    vocabulary: { title: t.vocabulary, values: progress.activeVocabulary, format: format.count },
    retention: { title: t.retention, values: progress.retention, format: format.share, max: 1 },
    selfGap: { title: t.selfGap, values: progress.selfGap, format: format.points, max: 3 },
  }[measure];
  return (
    <section aria-labelledby="curves-title">
      <h2 id="curves-title" className="visually-hidden">
        {t.tabs.curves}
      </h2>
      <div className="categories" role="group" aria-label={t.measure}>
        {MEASURES.map((other) => (
          <button
            key={other}
            type="button"
            aria-pressed={other === measure}
            onFocus={showWhole}
            onClick={() => {
              onMeasure(other);
            }}
          >
            {t.measures[other]}
          </button>
        ))}
      </div>
      <div className="card">
        <WeeklyChart key={measure} weeks={progress.weeks} {...chart} />
      </div>
      <p className="hint">{t.acquired(acquiredItems(data.states))}</p>
    </section>
  );
}

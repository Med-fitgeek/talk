// T4.1b, F-50: the daily session. It plays the plan's steps with the screens of the free mode,
// and keeps what is done in the stored session, so that an interrupted one resumes.
import {
  type ReviewItem,
  type ReviewPlan,
  type ReviewState,
  type Reviews,
  composeSession,
  dailySession,
  drillTimeLimitSeconds,
  isNotebookScenarioId,
  lastProductionType,
  lessonOf,
  lastRepartieFormat,
  nextStep,
  parisDayOf,
  pickFlashDrill,
  pickPersona,
  pickTopic,
  presentedFramework,
  producibleItems,
  recordSessionAttempt,
  recordSessionCard,
  recordSessionNotion,
  warmupLeft,
  withoutSpentNotion,
} from "@talk/engine";
import type {
  AnswerMode,
  CorpusEntry,
  EscalierEntry,
  NotionPathData,
  Profile,
  ReviewLogData,
  Session,
  SessionPlan,
  SessionStep,
  SessionUpdate,
} from "@talk/shared";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { ExerciseFrame } from "../exercise/ExerciseFrame.tsx";
import { Icon } from "../exercise/Icon.tsx";
import { DrillScreen } from "../flash-drill/DrillScreen.tsx";
import { JouteScreen } from "../joute/JouteScreen.tsx";
import { NotionScreen } from "../notion/NotionScreen.tsx";
import { ProductionScreen } from "../production/ProductionScreen.tsx";
import {
  frameworkCatalogue,
  imposableTechniques,
  techniqueCatalogue,
} from "../reviews/review-states.ts";
import { ReviewsScreen } from "../reviews/ReviewsScreen.tsx";
import { SpeakingScreen } from "../speaking/SpeakingScreen.tsx";
import { Closing, FinishedCard } from "./Closing.tsx";
import { HomeHeader } from "./HomeHeader.tsx";
import { SessionCard } from "./SessionCard.tsx";

const t = messages.session;

export interface SessionScreenProps {
  corpus: readonly CorpusEntry[];
  /** The notebook's entries: their variants are played in the repartie step (F-23). */
  notebook?: readonly EscalierEntry[];
  notionPaths?: readonly NotionPathData[];
  onNotionProgress?: (itemId: string, done: number) => void;
  /** What the learner's levels give access to (reviewCatalogue). */
  items: readonly ReviewItem[];
  profile: Profile;
  states: readonly ReviewState[];
  unlocked: ReadonlySet<string>;
  reviews: Reviews;
  log: readonly ReviewLogData[];
  store: Pick<
    Store,
    | "addAttempt"
    | "updateAttempt"
    | "listAttempts"
    | "listSessions"
    | "addSession"
    | "updateSession"
  >;
  onCardAnswer: (state: ReviewState, answer: ReviewLogData) => Promise<void>;
  onProduction: (itemId: string, cardType: string, valid: boolean, at: Date) => void;
  onTechniqueProduction: (techniqueId: string, valid: boolean, at: Date) => void;
  onAnswerModeChange: (mode: AnswerMode) => void;
  onOpenPath: () => void;
  /** A timed reply, straight from the home view (ADR 0020). */
  onQuickDrill?: (() => void) | undefined;
  /** The times of every answer, for the streak and the week; null until read. */
  answers?: readonly Date[] | null;
  /** Said on the home view only, never during an exercise. */
  notice?: ReactNode;
  /** The test on offer; first once it is under way or waits for its results. */
  assessment?: { card: ReactNode; first: boolean } | null;
  client?: Pick<ApiClient, "transcribe" | "evaluate" | "joute">;
  random?: () => number;
  now?: () => Date;
}

/** The exercise on screen: one warm-up, or one unit of another step. */
type Running =
  | { key: number; kind: "warmup"; planned: ReviewPlan }
  | { key: number; kind: "notion"; itemId: string }
  | {
      key: number;
      kind: "talk" | "items" | "repartie" | "joute";
      number: number;
      total: number;
      /** What the session already used, most recent first. */
      recent: string[];
    };

/** The notion the plan brings, by its name. */
function notionName(plan: SessionPlan, items: readonly ReviewItem[]): string | null {
  const step = plan.steps.find((s) => s.kind === "notion");
  const item = step?.kind === "notion" ? items.find((i) => i.id === step.itemId) : undefined;
  if (!item) return null;
  return "name" in item ? item.name : "form" in item ? item.form : null;
}

export function SessionScreen({
  corpus,
  notebook = [],
  notionPaths = [],
  onNotionProgress = () => undefined,
  items,
  profile,
  states,
  unlocked,
  reviews,
  log,
  store,
  onCardAnswer,
  onProduction,
  onTechniqueProduction,
  onAnswerModeChange,
  onOpenPath,
  onQuickDrill,
  answers = null,
  notice,
  assessment,
  client = api,
  random = Math.random,
  now = () => new Date(),
}: SessionScreenProps) {
  const online = useOnline();
  /** null until read. */
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [running, setRunning] = useState<Running | null>(null);
  /** The closing shows once the session ends here, and again on request. */
  const [closing, setClosing] = useState(false);
  /** Counts the evaluations that arrive. */
  const [revision, setRevision] = useState(0);
  /** The session being played, up to date before the store has written it. */
  const current = useRef<Session | null>(null);
  const skipped = useRef(new Set<number>());
  const units = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    void store
      .listSessions()
      .then(setSessions)
      .catch((error: unknown) => {
        console.error("Could not read the sessions", error);
      });
  }, [store]);

  function keep(session: Session) {
    current.current = session;
    setSessions((all) => [session, ...(all ?? []).filter((s) => s.id !== session.id)]);
  }

  /** Writes are queued by the store in this order, each with the whole of what it changes. */
  async function record(change: (session: Session) => SessionUpdate) {
    const session = current.current;
    if (!session) return;
    const changes = change(session);
    keep({ ...session, ...changes } as Session);
    await store.updateSession(session.id, changes).catch((error: unknown) => {
      console.error("Could not update the session", error);
    });
  }

  /** Attempts made here belong to the session, and count for its step. */
  const sessionStore: Pick<Store, "addAttempt" | "updateAttempt" | "listAttempts"> = {
    addAttempt: async (attempt) => {
      const saved = await store.addAttempt({
        ...attempt,
        sessionId: current.current?.id ?? null,
      });
      await record((session) => ({
        attemptIds: [...session.attemptIds, saved.id],
        plan: recordSessionAttempt(session.plan, saved.exerciseType, saved.joute),
      }));
      return saved;
    },
    updateAttempt: async (id, changes) => {
      const saved = await store.updateAttempt(id, changes);
      setRevision((n) => n + 1);
      return saved;
    },
    listAttempts: (options) => store.listAttempts(options),
  };

  /** The notion's step counts its own progress: its attempts are not the other steps' units. */
  const notionStore: typeof sessionStore = {
    ...sessionStore,
    addAttempt: async (attempt) => {
      const saved = await store.addAttempt({
        ...attempt,
        sessionId: current.current?.id ?? null,
      });
      await record((session) => ({ attemptIds: [...session.attemptIds, saved.id] }));
      return saved;
    },
  };

  /** Whether there is still something to draw for this step. */
  function hasContent(step: SessionStep): boolean {
    switch (step.kind) {
      case "warmup": {
        const left = warmupLeft(step);
        const known = (id: string) => items.some((item) => item.id === id);
        return left.cards.some((c) => known(c.itemId)) || known(left.newItemId ?? "");
      }
      case "repartie":
        if (step.format === "joute") {
          const level = profile.levels.repartie;
          return pickPersona({ corpus, level, recentPersonaIds: [], random }) !== null;
        }
        return (
          pickFlashDrill({
            corpus,
            level: profile.levels.repartie,
            recentScenarioIds: [],
            unlockedTechniqueIds: unlocked,
            random,
          }) !== null
        );
      case "notion":
        return (
          step.done < step.count &&
          lessonOf(corpus, step.itemId) !== null &&
          items.some((item) => item.id === step.itemId)
        );
      case "production": {
        if (step.type === "items") return producibleItems(items, states, now()).length > 0;
        const level = profile.levels.structuration;
        return (
          presentedFramework(frameworkCatalogue(corpus, level), states) !== null &&
          pickTopic({ corpus, level, recentTopicIds: [], random }) !== null
        );
      }
    }
  }

  /** Opens the next exercise; ends the session when nothing is left to do. */
  async function goOn() {
    const session = current.current;
    if (!session || busy.current) return;
    busy.current = true;
    try {
      // Steps of the notion's path taken outside the session count too.
      for (const step of session.plan.steps) {
        if (step.kind !== "notion") continue;
        const done = notionPaths.find((path) => path.itemId === step.itemId)?.done ?? 0;
        if (done > step.done) {
          await record((s) => ({ plan: recordSessionNotion(s.plan, step.itemId, done) }));
        }
      }
      // A notion discovered in the path since the plan was made is not offered again.
      const plan = withoutSpentNotion((current.current ?? session).plan, {
        items,
        states,
        now: now(),
      });
      if (plan !== (current.current ?? session).plan) await record(() => ({ plan }));
      const { steps } = plan;
      let index = nextStep(plan, { online, skipped: skipped.current });
      let step = index === null ? undefined : steps[index];
      while (index !== null && step && !hasContent(step)) {
        skipped.current.add(index);
        index = nextStep(plan, { online, skipped: skipped.current });
        step = index === null ? undefined : steps[index];
      }
      if (!step) {
        setRunning(null);
        // Offline, steps may be left: they wait for the network.
        if (nextStep(plan, { online: true, skipped: skipped.current }) === null) {
          setClosing(true);
          document.documentElement.scrollTop = 0;
          await record(() => ({ endedAt: now() }));
        }
        return;
      }
      units.current += 1;
      const key = units.current;
      if (step.kind === "notion") {
        setRunning({ key, kind: "notion", itemId: step.itemId });
        return;
      }
      if (step.kind === "warmup") {
        setRunning({ key, kind: "warmup", planned: warmupLeft(step) });
        return;
      }
      const attempts = await store.listAttempts().catch(() => []);
      const recent = attempts
        .filter((attempt) => session.attemptIds.includes(attempt.id))
        .flatMap((attempt) => attempt.itemIds);
      setRunning({
        key,
        kind: step.kind === "repartie" ? (step.format ?? "repartie") : step.type,
        number: step.done + 1,
        total: step.count,
        recent,
      });
    } finally {
      busy.current = false;
    }
  }

  function compose(list: readonly Session[]) {
    return composeSession({
      minutes: profile.sessionMinutes,
      corpus,
      items,
      states,
      levels: profile.levels,
      log,
      notionPaths,
      lastProduction: lastProductionType(list),
      lastRepartie: lastRepartieFormat(list),
      now: now(),
    });
  }

  async function begin() {
    if (!sessions) return;
    const today = dailySession(sessions, now());
    if (today.status === "finished") return;
    if (today.status === "resume") {
      keep(today.session);
    } else {
      const plan = compose(sessions);
      if (plan.steps.length === 0) return;
      const at = now();
      keep(
        await store.addSession({
          kind: "daily",
          day: parisDayOf(at),
          plan,
          startedAt: at,
          endedAt: null,
          attemptIds: [],
        }),
      );
    }
    skipped.current = new Set();
    await goOn();
  }

  if (!sessions) return null;

  if (running) {
    const next = () => void goOn();
    // Leaving keeps what was done: the session is resumed from the home view.
    const quit = () => {
      setRunning(null);
      document.documentElement.scrollTop = 0;
    };
    if (running.kind === "notion") {
      return (
        <NotionScreen
          key={running.key}
          corpus={corpus}
          itemId={running.itemId}
          paths={notionPaths}
          states={states}
          level={profile.levels.repartie}
          unlocked={unlocked}
          answerMode={profile.defaultAnswerMode}
          onAnswerModeChange={onAnswerModeChange}
          client={client}
          store={notionStore}
          random={random}
          onProgress={(itemId, done) => {
            onNotionProgress(itemId, done);
            void record((session) => ({
              plan: recordSessionNotion(session.plan, itemId, done),
            }));
          }}
          onProduction={onProduction}
          onQuit={quit}
          onFinished={next}
        />
      );
    }
    if (running.kind === "warmup") {
      // keep() puts the session being played first.
      const left = sessions[0]?.plan.steps.find((step) => step.kind === "warmup");
      const total = left ? left.cards.length + (left.newItem?.cardTypes.length ?? 0) : 0;
      return (
        <ExerciseFrame
          quitLabel={t.quit}
          onQuit={quit}
          progress={{ done: left?.done.length ?? 0, total }}
        >
          <ReviewsScreen
            key={running.key}
            title={t.steps.warmup}
            items={items}
            states={states}
            reviews={reviews}
            planned={running.planned}
            random={random}
            now={now}
            onSave={async (state, answer) => {
              const saved = onCardAnswer(state, answer);
              const recorded = record((session) => ({
                plan: recordSessionCard(session.plan, answer),
              }));
              await Promise.all([saved, recorded]);
            }}
            onFinished={next}
          />
        </ExerciseFrame>
      );
    }
    return (
      <ExerciseFrame
        quitLabel={t.quit}
        onQuit={quit}
        progress={{
          // In ink: what is done, not the exercise on screen.
          done: running.number - 1,
          total: running.total,
          label: t.current(t.steps[running.kind], running.number, running.total),
        }}
      >
        {running.kind === "repartie" && (
          <DrillScreen
            key={running.key}
            corpus={corpus}
            level={profile.levels.repartie}
            answerMode={profile.defaultAnswerMode}
            store={sessionStore}
            client={client}
            imposableTechniqueIds={imposableTechniques(states)}
            unlockedTechniqueIds={unlocked}
            onTechniqueProduction={onTechniqueProduction}
            onAnswerModeChange={onAnswerModeChange}
            initialRecent={running.recent.filter(
              (id) => id.startsWith("scenario.") || isNotebookScenarioId(id),
            )}
            notebook={notebook}
            onNext={next}
            nextLabel={t.continue}
            random={random}
          />
        )}
        {running.kind === "joute" && (
          <JouteScreen
            key={running.key}
            corpus={corpus}
            level={profile.levels.repartie}
            techniques={techniqueCatalogue(corpus, profile.levels.repartie, unlocked)}
            answerMode={profile.defaultAnswerMode}
            onAnswerModeChange={onAnswerModeChange}
            opponentVoice={profile.opponentVoice}
            store={sessionStore}
            client={client}
            onNext={next}
            nextLabel={t.continue}
            random={random}
          />
        )}
        {running.kind === "talk" && (
          <SpeakingScreen
            key={running.key}
            corpus={corpus}
            frameworks={frameworkCatalogue(corpus, profile.levels.structuration)}
            states={states}
            level={profile.levels.structuration}
            answerMode={profile.defaultAnswerMode}
            store={sessionStore}
            client={client}
            onAnswerModeChange={onAnswerModeChange}
            onProduction={onProduction}
            onNext={next}
            nextLabel={t.continue}
            random={random}
          />
        )}
        {running.kind === "items" && (
          <ProductionScreen
            answerMode={profile.defaultAnswerMode}
            onAnswerModeChange={onAnswerModeChange}
            key={running.key}
            items={items}
            states={states}
            store={sessionStore}
            client={client}
            onProduction={onProduction}
            initialRecent={running.recent}
            onNext={next}
            nextLabel={t.continue}
            random={random}
            now={now}
          />
        )}
      </ExerciseFrame>
    );
  }

  const today = dailySession(sessions, now());
  const summary = { store, revision, onOpenPath };
  if (today.status === "finished" && closing) {
    return (
      <Closing
        session={today.session}
        answers={answers}
        now={now()}
        {...summary}
        onClose={() => {
          setClosing(false);
        }}
      />
    );
  }

  const plan =
    today.status === "new"
      ? compose(sessions)
      : today.status === "resume"
        ? withoutSpentNotion(today.session.plan, { items, states, now: now() })
        : null;
  // Offline, only reviews that are left can be done.
  const blocked =
    !online &&
    plan !== null &&
    nextStep(plan, { online }) === null &&
    nextStep(plan, { online: true }) !== null;
  return (
    <div className="cascade">
      <HomeHeader
        title={today.status === "finished" ? messages.home.finished : messages.home.hello}
        answers={answers}
        online={online}
        now={now()}
      />
      {notice}
      {assessment?.first && assessment.card}
      {today.status === "finished" ? (
        <FinishedCard
          session={today.session}
          {...summary}
          onOpenSummary={() => {
            setClosing(true);
            document.documentElement.scrollTop = 0;
          }}
        />
      ) : plan && plan.steps.length > 0 ? (
        <SessionCard
          plan={plan}
          resumed={today.status === "resume"}
          notionName={notionName(plan, items)}
          minutes={profile.sessionMinutes}
          online={online}
          disabled={blocked}
          onStart={() => void begin()}
        />
      ) : (
        <section className="card" aria-labelledby="session-title">
          <h2 id="session-title">{t.title}</h2>
          <p role="status">{t.nothing}</p>
          <button type="button" className="button button-secondary" onClick={onOpenPath}>
            {t.toPath}
          </button>
        </section>
      )}
      {(Boolean(onQuickDrill) || (assessment && !assessment.first)) && (
        <section className="again" aria-labelledby="again-title">
          <h2 id="again-title">{messages.home.again}</h2>
          {onQuickDrill && (
            <button type="button" className="row shortcut" onClick={onQuickDrill}>
              <span className="glyph" aria-hidden="true">
                <Icon name="mic" />
              </span>
              <span className="row-body">
                <span className="row-name">{messages.home.quickDrill}</span>{" "}
                <span className="row-detail">
                  {messages.home.quickDrillDetail(drillTimeLimitSeconds(profile.levels.repartie))}
                </span>
              </span>
              <Icon name="next" />
            </button>
          )}
          {assessment && !assessment.first && assessment.card}
        </section>
      )}
    </div>
  );
}

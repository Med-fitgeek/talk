// T4.1b, F-50: the daily session. It plays the plan's steps with the screens of the free mode,
// and keeps what is done in the stored session, so that an interrupted one resumes.
import {
  type ReviewItem,
  type ReviewPlan,
  type ReviewState,
  type Reviews,
  composeSession,
  dailySession,
  isNotebookScenarioId,
  isStepDone,
  lastProductionType,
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
  warmupLeft,
} from "@talk/engine";
import type {
  AnswerMode,
  CorpusEntry,
  EscalierEntry,
  Profile,
  ReviewLogData,
  Session,
  SessionStep,
  SessionUpdate,
} from "@talk/shared";
import { useEffect, useRef, useState } from "react";

import { type ApiClient, api } from "../../api/client.ts";
import { messages } from "../../i18n/index.ts";
import { useOnline } from "../../network/useOnline.ts";
import type { Store } from "../../storage/index.ts";
import { DrillScreen } from "../flash-drill/DrillScreen.tsx";
import { JouteScreen } from "../joute/JouteScreen.tsx";
import { ProductionScreen } from "../production/ProductionScreen.tsx";
import {
  frameworkCatalogue,
  imposableTechniques,
  techniqueCatalogue,
} from "../reviews/review-states.ts";
import { ReviewsScreen } from "../reviews/ReviewsScreen.tsx";
import { SpeakingScreen } from "../speaking/SpeakingScreen.tsx";
import { Closing } from "./Closing.tsx";

const t = messages.session;

export interface SessionScreenProps {
  corpus: readonly CorpusEntry[];
  /** The notebook's entries: their variants are played in the repartie step (F-23). */
  notebook?: readonly EscalierEntry[];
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
  client?: Pick<ApiClient, "transcribe" | "evaluate" | "joute">;
  random?: () => number;
  now?: () => Date;
}

/** The exercise on screen: one warm-up, or one unit of another step. */
type Running =
  | { key: number; kind: "warmup"; planned: ReviewPlan }
  | {
      key: number;
      kind: "talk" | "items" | "repartie" | "joute";
      number: number;
      total: number;
      /** What the session already used, most recent first. */
      recent: string[];
    };

export function SessionScreen({
  corpus,
  notebook = [],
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
  client = api,
  random = Math.random,
  now = () => new Date(),
}: SessionScreenProps) {
  const online = useOnline();
  /** null until read. */
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [running, setRunning] = useState<Running | null>(null);
  const [empty, setEmpty] = useState(false);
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
      const { steps } = session.plan;
      let index = nextStep(session.plan, { online, skipped: skipped.current });
      let step = index === null ? undefined : steps[index];
      while (index !== null && step && !hasContent(step)) {
        skipped.current.add(index);
        index = nextStep(session.plan, { online, skipped: skipped.current });
        step = index === null ? undefined : steps[index];
      }
      if (!step) {
        setRunning(null);
        // Offline, steps may be left: they wait for the network.
        if (nextStep(session.plan, { online: true, skipped: skipped.current }) === null) {
          await record(() => ({ endedAt: now() }));
        }
        return;
      }
      units.current += 1;
      const key = units.current;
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
      if (plan.steps.length === 0) {
        setEmpty(true);
        return;
      }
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
    if (running.kind === "warmup") {
      return (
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
      );
    }
    return (
      <>
        <p className="session-progress">
          {t.current(t.steps[running.kind], running.number, running.total)}
        </p>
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
      </>
    );
  }

  const today = dailySession(sessions, now());
  if (today.status === "finished") {
    return (
      <Closing session={today.session} store={store} revision={revision} onOpenPath={onOpenPath} />
    );
  }

  const plan = today.status === "resume" ? today.session.plan : null;
  // Offline, a session under way goes on only if it has reviews left.
  const blocked = !online && plan !== null && nextStep(plan, { online }) === null;
  return (
    <section className="card" aria-labelledby="session-title">
      <h2 id="session-title">{t.title}</h2>
      {plan ? (
        <ul className="session-steps">
          {plan.steps.map((step, i) => (
            <li key={i} data-done={isStepDone(step)}>
              <span>{t.steps[stepName(step)]}</span>
              <span>
                {step.kind === "warmup"
                  ? t.cards(
                      step.done.length,
                      step.cards.length + (step.newItem?.cardTypes.length ?? 0),
                    )
                  : t.units(Math.min(step.done, step.count), step.count)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          {t.intro(
            profile.sessionMinutes,
            compose(sessions).steps.map((step) =>
              step.kind === "repartie" ? (step.format ?? step.kind) : step.kind,
            ),
          )}
        </p>
      )}
      {!online && <p className="hint">{t.offline}</p>}
      {empty ? (
        <p role="status">{t.nothing}</p>
      ) : (
        <button type="button" className="button" disabled={blocked} onClick={() => void begin()}>
          {plan ? t.resume : t.start}
        </button>
      )}
    </section>
  );
}

/** The label of a step in the list of the plan. */
function stepName(step: SessionStep) {
  if (step.kind === "production") return step.type;
  return step.kind === "repartie" ? (step.format ?? step.kind) : step.kind;
}

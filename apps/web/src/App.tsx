import {
  type ReviewState,
  type Reviews,
  assessmentItems,
  proposeAssessment,
  TECHNIQUE_CARD_TYPE,
  createReviews,
  recordProduction,
  nextRepartieLevel,
  unlockedLevels,
  unlockedTechniqueIds,
  discoverNotion,
  DISCOVERY_STEPS,
} from "@talk/engine";
import { CURRENT_METHOD } from "@talk/shared";
import type {
  AnswerMode,
  Assessment,
  EscalierEntry,
  NewEscalierEntry,
  NotionPathData,
  Profile,
  ProfileSettings,
  ReviewLogData,
  ReviewStateRecord,
  AssessmentUpdate,
  AttemptUpdate,
  NewAssessment,
  NewAttempt,
  NewSession,
  SessionUpdate,
} from "@talk/shared";
import { useEffect, useMemo, useState } from "react";
import corpus from "virtual:corpus";
import { useRegisterSW } from "virtual:pwa-register/react";

import { AssessmentCard } from "./features/assessment/AssessmentCard.tsx";
import { AssessmentScreen } from "./features/assessment/AssessmentScreen.tsx";
import { DataSettings } from "./features/data/DataSettings.tsx";
import { ResetScreen } from "./features/reset/ResetScreen.tsx";
import { PrivacyNotice } from "./features/privacy/PrivacyNotice.tsx";
import { MicTest } from "./features/mic-test/MicTest.tsx";
import type { ExerciseChoice } from "./features/path/Exercise.tsx";
import { PathScreen } from "./features/path/PathScreen.tsx";
import {
  reviewCatalogue,
  toEngineState,
  toStoredState,
  upsertState,
} from "./features/reviews/review-states.ts";
import { TabBar, type View } from "./features/nav/TabBar.tsx";
import { LevelOpened } from "./features/progress/LevelOpened.tsx";
import { ProgressScreen } from "./features/progress/ProgressScreen.tsx";
import { ReminderSettings } from "./features/reminder/ReminderSettings.tsx";
import { SessionScreen } from "./features/session/SessionScreen.tsx";
import { DurationSettings } from "./features/settings/DurationSettings.tsx";
import { ThemeSettings } from "./features/settings/ThemeSettings.tsx";
import { VoiceSettings } from "./features/settings/VoiceSettings.tsx";
import { messages } from "./i18n/index.ts";
import { type Store, requestPersistentStorage, store as defaultStore } from "./storage/index.ts";

export function App({ store = defaultStore }: { store?: Store }) {
  const {
    offlineReady: [offlineReady],
  } = useRegisterSW();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reviews, setReviews] = useState<Reviews | null>(null);
  const [reviewStates, setReviewStates] = useState<ReviewState[] | null>(null);
  const [log, setLog] = useState<ReviewLogData[] | null>(null);
  /** When exercises were answered, for the streak; cards are in the log. */
  const [exercised, setExercised] = useState<Date[] | null>(null);
  const [assessments, setAssessments] = useState<Assessment[] | null>(null);
  /** Counts the changes to stored attempts, such as an evaluation that arrives. */
  const [updates, setUpdates] = useState(0);
  const [notebook, setNotebook] = useState<EscalierEntry[]>([]);
  /** How far each notion's path was taken; null until read. */
  const [notionPaths, setNotionPaths] = useState<NotionPathData[] | null>(null);
  /** The test on screen, in place of the session; kept mounted so that evaluations go on. */
  const [test, setTest] = useState<{
    initial: Parameters<typeof AssessmentScreen>[0]["initial"];
    shown: boolean;
  } | null>(null);
  const [view, setView] = useState<View>("today");
  // The last of "today" and "path" seen stays mounted under the other views, so that an exercise
  // in progress survives a look elsewhere. The two are never mounted together.
  const [practice, setPractice] = useState<"today" | "path">("today");

  /** An exercise asked from the home view: the path opens on it. */
  const [shortcut, setShortcut] = useState<ExerciseChoice | null>(null);

  /** F-45: there is progress from before the current method, to be erased with consent. */
  const [resetDue, setResetDue] = useState(false);

  // The profile is the reference; public/theme.js keeps a copy for the next first paint.
  const theme = profile ? (profile.theme ?? "auto") : null;
  useEffect(() => {
    if (theme) window.talkTheme?.(theme);
  }, [theme]);

  useEffect(() => {
    if (!profile || profile.method === CURRENT_METHOD) return;
    void (async () => {
      const data = await store.exportData();
      if (Object.values(data).every((records) => !Array.isArray(records) || records.length === 0)) {
        setProfile(await store.updateProfile({ method: CURRENT_METHOD }));
      } else {
        setResetDue(true);
      }
    })().catch((error: unknown) => {
      console.error("Could not check the progress", error);
    });
  }, [profile, store]);

  useEffect(() => {
    void store.getProfile().then(setProfile);
    void createReviews().then(setReviews);
    void store.listReviewStates().then((records) => {
      setReviewStates(records.map(toEngineState));
    });
    void store
      .listReviewLogs()
      .then(setLog)
      .catch((error: unknown) => {
        console.error("Could not read the review log", error);
      });
    void store
      .listAttempts()
      .then((attempts) => {
        setExercised(attempts.filter((a) => a.answerText !== "").map((a) => a.createdAt));
      })
      .catch((error: unknown) => {
        console.error("Could not read the attempts", error);
      });
    void store
      .listAssessments()
      .then(setAssessments)
      .catch((error: unknown) => {
        console.error("Could not read the tests", error);
      });
    void store
      .listNotionPaths()
      .then(setNotionPaths)
      .catch((error: unknown) => {
        console.error("Could not read the notion paths", error);
      });
    void store
      .listEscalierEntries()
      .then(setNotebook)
      .catch((error: unknown) => {
        console.error("Could not read the notebook", error);
      });
    // ADR 0002: data lives only here, so ask the browser to keep it.
    void requestPersistentStorage();
  }, [store]);

  // F-43: a level of vocabulary or figures opens once everything below was presented.
  useEffect(() => {
    if (!profile || !reviewStates) return;
    const levels = unlockedLevels(corpus, reviewStates, profile.levels);
    const { vocabulaire, figures } = profile.levels;
    if (levels.vocabulaire === vocabulaire && levels.figures === figures) return;
    // Only these two levels: the repartie one may have moved in the meantime.
    void store
      .getProfile()
      .then((current) =>
        store.updateProfile({
          levels: {
            ...current.levels,
            vocabulaire: levels.vocabulaire,
            figures: levels.figures,
          },
        }),
      )
      .then(setProfile)
      .catch((error: unknown) => {
        console.error("Could not open the level", error);
      });
  }, [profile, reviewStates, store]);

  // F-24: a repartie level opens from what was done on the device, one at a time, and stays open.
  // Checked when something is done, not when the level changes.
  useEffect(() => {
    void (async () => {
      const [{ levels, repartieLevelSince }, attempts, states] = await Promise.all([
        store.getProfile(),
        store.listAttempts(),
        store.listReviewStates(),
      ]);
      const level = nextRepartieLevel({
        corpus,
        level: levels.repartie,
        attempts,
        states,
        since: repartieLevelSince,
      });
      if (level === levels.repartie) return;
      const current = await store.getProfile();
      if (current.levels.repartie >= level) return;
      setProfile(
        await store.updateProfile({
          levels: { ...current.levels, repartie: level },
          repartieLevelSince: new Date(),
        }),
      );
    })().catch((error: unknown) => {
      console.error("Could not open the level", error);
    });
  }, [store, exercised, reviewStates, updates]);

  /** The store as the exercises use it: an answered one counts towards the streak at once. */
  const exerciseStore = useMemo(
    () => ({
      addAttempt: async (attempt: NewAttempt) => {
        const saved = await store.addAttempt(attempt);
        if (saved.answerText !== "") {
          setExercised((current) => [...(current ?? []), saved.createdAt]);
        }
        return saved;
      },
      updateAttempt: async (id: string, changes: AttemptUpdate) => {
        const saved = await store.updateAttempt(id, changes);
        setUpdates((n) => n + 1);
        return saved;
      },
      listAttempts: (options?: { limit?: number }) => store.listAttempts(options),
      listSessions: () => store.listSessions(),
      addSession: (session: NewSession) => store.addSession(session),
      updateSession: (id: string, changes: SessionUpdate) => store.updateSession(id, changes),
      addAssessment: (assessment: NewAssessment) => store.addAssessment(assessment),
      updateAssessment: (id: string, changes: AssessmentUpdate) =>
        store.updateAssessment(id, changes),
    }),
    [store],
  );

  function keepAssessment(assessment: Assessment) {
    setAssessments((current) => [
      assessment,
      ...(current ?? []).filter((a) => a.id !== assessment.id),
    ]);
  }

  async function addToNotebook(entry: NewEscalierEntry) {
    const saved = await store.addEscalierEntry(entry);
    setNotebook((current) => [saved, ...current]);
  }

  async function deleteFromNotebook(id: string) {
    await store.deleteEscalierEntry(id);
    setNotebook((current) => current.filter((entry) => entry.id !== id));
  }

  async function updateProfile(changes: Partial<ProfileSettings>) {
    setProfile(await store.updateProfile(changes));
  }

  async function saveReviewState(state: ReviewState) {
    keepState(await store.saveReviewState(toStoredState(state)));
  }

  /** An answer to a card also goes into the review log. */
  async function saveCardReview(state: ReviewState, answer: ReviewLogData) {
    keepState(await store.recordCardReview(toStoredState(state), answer));
    setLog((current) => [...(current ?? []), answer]);
  }

  /** ADR 0019: a notion is discovered once its lesson and recognition are done. */
  async function saveNotionProgress(itemId: string, done: number) {
    const paths = await store.listNotionPaths();
    if (done <= (paths.find((path) => path.itemId === itemId)?.done ?? 0)) return;
    const item = items.find((other) => other.id === itemId);
    if (done >= DISCOVERY_STEPS && item && reviews) {
      const states = (await store.listReviewStates()).map(toEngineState);
      for (const state of discoverNotion({ reviews, item, states, now: new Date() })) {
        await saveReviewState(state);
      }
    }
    const saved = await store.saveNotionPath({ itemId, done });
    setNotionPaths((current) => [...(current ?? []).filter((p) => p.itemId !== itemId), saved]);
  }

  function recordNotionProgress(itemId: string, done: number) {
    void saveNotionProgress(itemId, done).catch((error: unknown) => {
      console.error("Could not save the notion's path", error);
    });
  }

  function open(target: View) {
    setShortcut(null);
    setView(target);
    // The tabs are reachable from anywhere in a view; the next one starts at its top.
    document.documentElement.scrollTop = 0;
    if (target === "today" || target === "path") setPractice(target);
  }

  function keepState(record: ReviewStateRecord) {
    setReviewStates((current) => upsertState(current ?? [], toEngineState(record)));
  }

  /** ADR 0010 rule 3: a drill with an imposed technique counts towards acquiring it. */
  function recordTechniqueProduction(techniqueId: string, valid: boolean, at: Date) {
    void recordItemProduction(techniqueId, TECHNIQUE_CARD_TYPE, valid, at);
  }

  /** Reads the card as stored now: it may have been reviewed while the evaluation was running. */
  async function recordItemProduction(itemId: string, cardType: string, valid: boolean, at: Date) {
    const record = (await store.listReviewStates()).find(
      (r) => r.itemId === itemId && r.cardType === cardType,
    );
    if (record) await saveReviewState(recordProduction(toEngineState(record), { valid, at }));
  }

  function recordProductionOf(itemId: string, cardType: string, valid: boolean, at: Date) {
    void recordItemProduction(itemId, cardType, valid, at);
  }

  /** F-10: the mode chosen for an exercise becomes the profile's default. */
  function changeAnswerMode(defaultAnswerMode: AnswerMode) {
    void updateProfile({ defaultAnswerMode });
  }

  // Techniques their framework opened (F-32).
  const unlocked = unlockedTechniqueIds(corpus, reviewStates ?? []);
  const items = profile ? reviewCatalogue(corpus, profile.levels, unlocked) : [];

  const proposal = assessments && proposeAssessment(assessments, new Date());
  // Nothing to offer without the items of the version (ADR 0012).
  const offered =
    proposal && (proposal.status !== "due" || assessmentItems(corpus, proposal.form).length > 0)
      ? proposal
      : null;

  function openTest() {
    if (!offered || offered.status === "none") return;
    const initial = offered.status === "due" ? offered : offered.assessment;
    setTest((current) => (current ? { ...current, shown: true } : { initial, shown: true }));
  }

  /** A finished test still waiting for evaluations stays mounted, so that they go on. */
  function leaveTest() {
    const pending = assessments?.some((a) => a.completedAt !== null && a.scores === null);
    setTest((current) => (current && pending ? { ...current, shown: false } : null));
  }

  return (
    <main className="app">
      <p role="status" className="status app-status">
        {offlineReady ? messages.status.offlineReady : ""}
      </p>
      {resetDue && <ResetScreen store={store} />}
      {profile?.method === CURRENT_METHOD &&
        (profile.privacyAcknowledgedAt === null ? (
          <PrivacyNotice
            onAcknowledge={() => void updateProfile({ privacyAcknowledgedAt: new Date() })}
          />
        ) : (
          <>
            {practice === "today" && reviews && reviewStates && log && notionPaths && (
              <div hidden={view !== "today"}>
                {test && (
                  <div hidden={!test.shown}>
                    <AssessmentScreen
                      corpus={corpus}
                      profile={profile}
                      store={exerciseStore}
                      initial={test.initial}
                      onChange={keepAssessment}
                      onLeave={leaveTest}
                    />
                  </div>
                )}
                <div hidden={test?.shown === true}>
                  <SessionScreen
                    answers={exercised && [...exercised, ...log.map((l) => l.reviewedAt)]}
                    notice={
                      profile.levels.repartie > (profile.seenRepartieLevel ?? 1) && (
                        <LevelOpened
                          level={profile.levels.repartie}
                          onSeen={() =>
                            void updateProfile({ seenRepartieLevel: profile.levels.repartie })
                          }
                        />
                      )
                    }
                    assessment={
                      offered && {
                        card: (
                          <AssessmentCard
                            proposal={offered}
                            compact={offered.status === "due"}
                            onOpen={openTest}
                          />
                        ),
                        first: offered.status !== "due",
                      }
                    }
                    corpus={corpus}
                    notebook={notebook}
                    notionPaths={notionPaths}
                    onNotionProgress={recordNotionProgress}
                    items={items}
                    profile={profile}
                    states={reviewStates}
                    unlocked={unlocked}
                    reviews={reviews}
                    log={log}
                    store={exerciseStore}
                    onCardAnswer={saveCardReview}
                    onProduction={recordProductionOf}
                    onTechniqueProduction={recordTechniqueProduction}
                    onAnswerModeChange={changeAnswerMode}
                    onOpenPath={() => {
                      open("path");
                    }}
                    onQuickDrill={() => {
                      open("path");
                      setShortcut({ format: "drill" });
                    }}
                  />
                </div>
              </div>
            )}
            {practice === "path" && reviews && reviewStates && log && notionPaths && (
              <div hidden={view !== "path"}>
                <PathScreen
                  visible={view === "path"}
                  shortcut={shortcut}
                  corpus={corpus}
                  notebook={notebook}
                  notionPaths={notionPaths}
                  onNotionProgress={recordNotionProgress}
                  onNotebookAdd={addToNotebook}
                  onNotebookDelete={deleteFromNotebook}
                  items={items}
                  profile={profile}
                  states={reviewStates}
                  unlocked={unlocked}
                  reviews={reviews}
                  log={log}
                  store={exerciseStore}
                  onCardAnswer={saveCardReview}
                  onProduction={recordProductionOf}
                  onTechniqueProduction={recordTechniqueProduction}
                  onAnswerModeChange={changeAnswerMode}
                />
              </div>
            )}
            {view === "progress" && (
              <ProgressScreen
                store={store}
                corpus={corpus}
                level={profile.levels.repartie}
                levelSince={profile.repartieLevelSince}
                unlockedTechniqueIds={unlocked}
                onProduction={recordProductionOf}
              />
            )}
            {view === "settings" && (
              <div className="cascade">
                <h1 className="page-title">{messages.settings.title}</h1>
                <h2 className="group-title">{messages.settings.session}</h2>
                <div className="group">
                  <DurationSettings
                    minutes={profile.sessionMinutes}
                    onChange={(sessionMinutes) => void updateProfile({ sessionMinutes })}
                  />
                  <VoiceSettings
                    opponentVoice={profile.opponentVoice}
                    onChange={(opponentVoice) => void updateProfile({ opponentVoice })}
                  />
                </div>
                <h2 className="group-title">{messages.settings.display}</h2>
                <div className="group">
                  <ThemeSettings
                    theme={profile.theme ?? "auto"}
                    onChange={(theme) => void updateProfile({ theme })}
                  />
                </div>
                <h2 className="group-title">{messages.settings.reminderAndMic}</h2>
                <div className="group">
                  <ReminderSettings
                    reminderTime={profile.reminderTime}
                    onReminderTimeChange={(reminderTime) => updateProfile({ reminderTime })}
                  />
                  <MicTest />
                </div>
                <DataSettings store={store} />
                <p className="hint">{messages.status.install}</p>
              </div>
            )}
            <TabBar view={view} onOpen={open} />
          </>
        ))}
    </main>
  );
}

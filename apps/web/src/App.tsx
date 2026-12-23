import {
  type ReviewState,
  type Reviews,
  TECHNIQUE_CARD_TYPE,
  createReviews,
  recordProduction,
  unlockedTechniqueIds,
} from "@talk/engine";
import type { Profile, ProfileSettings, ReviewLogData, ReviewStateRecord } from "@talk/shared";
import { useEffect, useState } from "react";
import corpus from "virtual:corpus";
import { useRegisterSW } from "virtual:pwa-register/react";

import { TechniquesPage } from "./features/catalogue/TechniquesPage.tsx";
import { DrillScreen } from "./features/flash-drill/DrillScreen.tsx";
import { PrivacyNotice } from "./features/privacy/PrivacyNotice.tsx";
import { ProductionScreen } from "./features/production/ProductionScreen.tsx";
import { MicTest } from "./features/mic-test/MicTest.tsx";
import { SpeakingScreen } from "./features/speaking/SpeakingScreen.tsx";
import { ReviewsScreen } from "./features/reviews/ReviewsScreen.tsx";
import {
  frameworkCatalogue,
  imposableTechniques,
  reviewCatalogue,
  techniqueCatalogue,
  toEngineState,
  toStoredState,
  upsertState,
} from "./features/reviews/review-states.ts";
import { ReminderSettings } from "./features/reminder/ReminderSettings.tsx";
import { messages } from "./i18n/index.ts";
import { type Store, requestPersistentStorage, store as defaultStore } from "./storage/index.ts";

export function App({ store = defaultStore }: { store?: Store }) {
  const {
    offlineReady: [offlineReady],
  } = useRegisterSW();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reviews, setReviews] = useState<Reviews | null>(null);
  const [reviewStates, setReviewStates] = useState<ReviewState[] | null>(null);
  const [view, setView] = useState<"today" | "techniques">("today");

  useEffect(() => {
    void store.getProfile().then(setProfile);
    void createReviews().then(setReviews);
    void store.listReviewStates().then((records) => {
      setReviewStates(records.map(toEngineState));
    });
    // ADR 0002: data lives only here, so ask the browser to keep it.
    void requestPersistentStorage();
  }, [store]);

  async function updateProfile(changes: Partial<ProfileSettings>) {
    setProfile(await store.updateProfile(changes));
  }

  async function saveReviewState(state: ReviewState) {
    keepState(await store.saveReviewState(toStoredState(state)));
  }

  /** An answer to a card also goes into the review log. */
  async function saveCardReview(state: ReviewState, answer: ReviewLogData) {
    keepState(await store.recordCardReview(toStoredState(state), answer));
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

  // Techniques their framework opened (F-32).
  const unlocked = unlockedTechniqueIds(corpus, reviewStates ?? []);

  return (
    <main className="app">
      <h1>{messages.app.name}</h1>
      <p className="tagline">{messages.app.tagline}</p>
      <p className="hint">{messages.status.install}</p>
      <p role="status" className="status">
        {offlineReady ? messages.status.offlineReady : ""}
      </p>
      {profile &&
        (profile.privacyAcknowledgedAt === null ? (
          <PrivacyNotice
            onAcknowledge={() => void updateProfile({ privacyAcknowledgedAt: new Date() })}
          />
        ) : (
          <>
            <nav className="tabs" aria-label={messages.nav.label}>
              {(["today", "techniques"] as const).map((target) => (
                <button
                  key={target}
                  type="button"
                  className="tab"
                  aria-current={view === target ? "page" : undefined}
                  onClick={() => {
                    setView(target);
                  }}
                >
                  {messages.nav[target]}
                </button>
              ))}
            </nav>
            {/* Hidden rather than unmounted: a drill or review in progress survives a look at the catalogue. */}
            <div hidden={view !== "today"}>
              {reviews && reviewStates && (
                <>
                  <ReviewsScreen
                    items={reviewCatalogue(corpus, profile.levels, unlocked)}
                    states={reviewStates}
                    reviews={reviews}
                    onSave={saveCardReview}
                  />
                  <SpeakingScreen
                    corpus={corpus}
                    frameworks={frameworkCatalogue(corpus, profile.levels.structuration)}
                    states={reviewStates}
                    level={profile.levels.structuration}
                    answerMode={profile.defaultAnswerMode}
                    store={store}
                    onAnswerModeChange={(defaultAnswerMode) =>
                      void updateProfile({ defaultAnswerMode })
                    }
                    onProduction={(itemId, cardType, valid, at) =>
                      void recordItemProduction(itemId, cardType, valid, at)
                    }
                  />
                  <ProductionScreen
                    items={reviewCatalogue(corpus, profile.levels, unlocked)}
                    states={reviewStates}
                    store={store}
                    onProduction={(itemId, cardType, valid, at) =>
                      void recordItemProduction(itemId, cardType, valid, at)
                    }
                  />
                  <DrillScreen
                    corpus={corpus}
                    level={profile.levels.repartie}
                    answerMode={profile.defaultAnswerMode}
                    store={store}
                    imposableTechniqueIds={imposableTechniques(reviewStates)}
                    unlockedTechniqueIds={unlocked}
                    onTechniqueProduction={recordTechniqueProduction}
                    // F-10: the mode chosen for a drill becomes the profile's default.
                    onAnswerModeChange={(defaultAnswerMode) =>
                      void updateProfile({ defaultAnswerMode })
                    }
                  />
                </>
              )}
              <MicTest />
              <ReminderSettings
                reminderTime={profile.reminderTime}
                onReminderTimeChange={(reminderTime) => updateProfile({ reminderTime })}
              />
            </div>
            {view === "techniques" && reviewStates && (
              <TechniquesPage
                catalogue={techniqueCatalogue(corpus, profile.levels.repartie, unlocked)}
                frameworks={frameworkCatalogue(corpus, profile.levels.structuration)}
                states={reviewStates}
              />
            )}
          </>
        ))}
    </main>
  );
}

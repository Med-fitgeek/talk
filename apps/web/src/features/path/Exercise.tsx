// T4.2, F-51: outside the daily session, the learner picks a format, from the paths (T6.3b).
import {
  cardsLeftToday,
  planModuleReviews,
  type ReviewItem,
  type ReviewState,
  type Reviews,
} from "@talk/engine";
import type {
  AnswerMode,
  CorpusEntry,
  EscalierEntry,
  ModuleId,
  NewEscalierEntry,
  Profile,
  ReviewLogData,
} from "@talk/shared";
import type { ReactNode } from "react";

import type { Store } from "../../storage/index.ts";
import { DrillScreen } from "../flash-drill/DrillScreen.tsx";
import { JouteScreen } from "../joute/JouteScreen.tsx";
import { NotebookScreen } from "../notebook/NotebookScreen.tsx";
import { ProductionScreen } from "../production/ProductionScreen.tsx";
import {
  frameworkCatalogue,
  imposableTechniques,
  techniqueCatalogue,
} from "../reviews/review-states.ts";
import { ReviewsScreen } from "../reviews/ReviewsScreen.tsx";
import { SpeakingScreen } from "../speaking/SpeakingScreen.tsx";

export type Format = "cards" | "talk" | "production" | "joute" | "notebook" | "drill" | "imposed";

export interface ExerciseChoice {
  /** Left out for the reviews of every module, mixed (pedagogy.md: entrelacement). */
  module?: ModuleId;
  format: Format;
}

export interface ExerciseProps {
  corpus: readonly CorpusEntry[];
  notebook: readonly EscalierEntry[];
  onNotebookAdd: (entry: NewEscalierEntry) => Promise<void>;
  onNotebookDelete: (id: string) => Promise<void>;
  /** What the learner's levels give access to (reviewCatalogue). */
  items: readonly ReviewItem[];
  profile: Profile;
  states: readonly ReviewState[];
  unlocked: ReadonlySet<string>;
  reviews: Reviews;
  log: readonly ReviewLogData[];
  store: Pick<Store, "addAttempt" | "updateAttempt" | "listAttempts">;
  onCardAnswer: (state: ReviewState, answer: ReviewLogData) => Promise<void>;
  onProduction: (itemId: string, cardType: string, valid: boolean, at: Date) => void;
  onTechniqueProduction: (techniqueId: string, valid: boolean, at: Date) => void;
  onAnswerModeChange: (mode: AnswerMode) => void;
}

export function Exercise({
  choice,
  corpus,
  notebook,
  onNotebookAdd,
  onNotebookDelete,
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
}: ExerciseProps & { choice: ExerciseChoice }): ReactNode {
  const cards = (module?: ModuleId) => (
    <ReviewsScreen
      items={items}
      states={states}
      reviews={reviews}
      log={log}
      onSave={onCardAnswer}
      {...(module
        ? {
            planned: planModuleReviews({
              items,
              states,
              now: new Date(),
              limit: cardsLeftToday(log, new Date()),
              module,
            }),
          }
        : {})}
    />
  );
  const { module, format } = choice;
  switch (format) {
    case "cards":
      return cards(module);
    case "talk":
      return (
        <SpeakingScreen
          corpus={corpus}
          frameworks={frameworkCatalogue(corpus, profile.levels.structuration)}
          states={states}
          level={profile.levels.structuration}
          answerMode={profile.defaultAnswerMode}
          store={store}
          onAnswerModeChange={onAnswerModeChange}
          onProduction={onProduction}
        />
      );
    case "production":
      return (
        <ProductionScreen
          items={items.filter((item) => item.module === module)}
          states={states}
          store={store}
          onProduction={onProduction}
        />
      );
    case "joute":
      return (
        <JouteScreen
          corpus={corpus}
          level={profile.levels.repartie}
          techniques={techniqueCatalogue(corpus, profile.levels.repartie, unlocked)}
          answerMode={profile.defaultAnswerMode}
          onAnswerModeChange={onAnswerModeChange}
          opponentVoice={profile.opponentVoice}
          store={store}
        />
      );
    case "notebook":
      return (
        <NotebookScreen
          corpus={corpus}
          level={profile.levels.repartie}
          entries={notebook}
          onAdd={onNotebookAdd}
          onDelete={onNotebookDelete}
          answerMode={profile.defaultAnswerMode}
          onAnswerModeChange={onAnswerModeChange}
          store={store}
        />
      );
    case "drill":
    case "imposed":
      return (
        <DrillScreen
          corpus={corpus}
          level={profile.levels.repartie}
          answerMode={profile.defaultAnswerMode}
          store={store}
          imposableTechniqueIds={imposableTechniques(states)}
          unlockedTechniqueIds={unlocked}
          imposeTechnique={format === "imposed"}
          notebook={format === "drill" ? notebook : []}
          onTechniqueProduction={onTechniqueProduction}
          // F-10: the mode chosen for a drill becomes the profile's default.
          onAnswerModeChange={onAnswerModeChange}
        />
      );
  }
}

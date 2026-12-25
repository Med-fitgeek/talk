// T4.2, F-51: outside the daily session, the learner picks a format, from the paths (T6.3b).
import {
  cardsLeftToday,
  imposableTechniqueIds,
  lessonOf,
  planItemReviews,
  type ReviewItem,
  type ReviewState,
  type Reviews,
} from "@talk/engine";
import type {
  AnswerMode,
  CorpusEntry,
  EscalierEntry,
  NewEscalierEntry,
  NotionPathData,
  Profile,
  ReviewLogData,
} from "@talk/shared";
import type { ReactNode } from "react";

import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { DrillScreen } from "../flash-drill/DrillScreen.tsx";
import { JouteScreen } from "../joute/JouteScreen.tsx";
import { NotebookScreen } from "../notebook/NotebookScreen.tsx";
import { ProductionScreen } from "../production/ProductionScreen.tsx";
import { frameworkCatalogue, techniqueCatalogue } from "../reviews/review-states.ts";
import { ReviewsScreen, type ReviewsScreenProps } from "../reviews/ReviewsScreen.tsx";
import { SpeakingScreen } from "../speaking/SpeakingScreen.tsx";

const t = messages.path;

export type ExerciseChoice =
  /** The reviews of every module, mixed (pedagogy.md: entrelacement). */
  | { format: "cards" }
  | { format: "drill" | "joute" | "notebook" }
  /** The exercises of one step (T6.3c). */
  | { format: "step-cards" | "production"; itemIds: readonly string[] }
  | { format: "discover"; itemId: string }
  /** A notion that has a lesson: its path, or the lesson alone (ADR 0019). */
  | { format: "notion"; itemId: string }
  | { format: "lesson"; itemId: string }
  | { format: "talk"; frameworkId: string }
  | { format: "imposed"; techniqueId: string };

export interface ExerciseProps {
  corpus: readonly CorpusEntry[];
  notebook: readonly EscalierEntry[];
  notionPaths: readonly NotionPathData[];
  onNotionProgress: (itemId: string, done: number) => void;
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
  notionPaths,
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
}: ExerciseProps & {
  choice: Exclude<ExerciseChoice, { format: "notion" | "lesson" }>;
}): ReactNode {
  const cards = (
    only?: Pick<ReviewsScreenProps, "planned" | "title" | "doneText" | "discovering">,
  ) => (
    <ReviewsScreen
      items={items}
      states={states}
      reviews={reviews}
      log={log}
      onSave={onCardAnswer}
      {...only}
    />
  );

  switch (choice.format) {
    case "cards":
      // A notion with a lesson is not introduced by a card: its path does that.
      return (
        <ReviewsScreen
          items={items.filter(
            (item) => states.some((s) => s.itemId === item.id) || !lessonOf(corpus, item.id),
          )}
          states={states}
          reviews={reviews}
          log={log}
          onSave={onCardAnswer}
        />
      );
    case "step-cards": {
      const now = new Date();
      return cards({
        planned: planItemReviews({
          items,
          states,
          now,
          limit: cardsLeftToday(log, now),
          itemIds: new Set(choice.itemIds),
        }),
        doneText: t.stepCardsDone,
      });
    }
    case "discover":
      return cards({
        planned: { cards: [], newItemId: choice.itemId },
        title: t.discoveryTitle,
        doneText: t.discovered,
        discovering: true,
      });
    case "talk":
      return (
        <SpeakingScreen
          corpus={corpus}
          frameworks={frameworkCatalogue(corpus, profile.levels.structuration).filter(
            (framework) => framework.id === choice.frameworkId,
          )}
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
          answerMode={profile.defaultAnswerMode}
          onAnswerModeChange={onAnswerModeChange}
          items={items.filter((item) => choice.itemIds.includes(item.id))}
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
    case "imposed": {
      const imposable = imposableTechniqueIds(states, notionPaths);
      return (
        <DrillScreen
          corpus={corpus}
          level={profile.levels.repartie}
          answerMode={profile.defaultAnswerMode}
          store={store}
          imposableTechniqueIds={
            choice.format === "imposed"
              ? imposable.filter((id) => id === choice.techniqueId)
              : imposable
          }
          unlockedTechniqueIds={unlocked}
          imposeTechnique={choice.format === "imposed"}
          notebook={choice.format === "drill" ? notebook : []}
          onTechniqueProduction={onTechniqueProduction}
          // F-10: the mode chosen for a drill becomes the profile's default.
          onAnswerModeChange={onAnswerModeChange}
        />
      );
    }
  }
}

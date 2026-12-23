// T4.2, F-51: outside the daily session, the learner picks a module and a format.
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
import { type ReactNode, useState } from "react";

import { messages } from "../../i18n/index.ts";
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

const t = messages.free;

const FORMATS = {
  repartie: ["drill", "imposed", "joute", "cards", "notebook"],
  structuration: ["talk", "cards"],
  vocabulaire: ["cards", "production"],
  figures: ["cards", "production"],
} as const;
type Module = keyof typeof FORMATS;
type Format = (typeof FORMATS)[Module][number];

/** "all" is the reviews of every module, mixed (pedagogy.md: entrelacement). */
type Choice = "all" | { module: Module; format: Format };

export interface FreeModeProps {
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

export function FreeMode(props: FreeModeProps) {
  const [choice, setChoice] = useState<Choice | null>(null);

  if (choice === null) {
    return (
      <>
        <section className="card">
          <button
            type="button"
            className="button"
            onClick={() => {
              setChoice("all");
            }}
          >
            {t.allReviews}
          </button>
        </section>
        {(Object.keys(FORMATS) as Module[]).map((module) => (
          <section key={module} className="card" aria-labelledby={`free-${module}`}>
            <h2 id={`free-${module}`}>{t.modules[module]}</h2>
            <div className="actions">
              {FORMATS[module].map((format) => (
                <button
                  key={format}
                  type="button"
                  className="button button-secondary"
                  onClick={() => {
                    setChoice({ module, format });
                  }}
                >
                  {t.formats[module][format as keyof (typeof t.formats)[Module]]}
                </button>
              ))}
            </div>
          </section>
        ))}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        className="button button-secondary back"
        onClick={() => {
          setChoice(null);
        }}
      >
        {t.back}
      </button>
      <Exercise choice={choice} {...props} />
    </>
  );
}

function Exercise({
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
}: FreeModeProps & { choice: Choice }): ReactNode {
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
  if (choice === "all") return cards();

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

import {
  cardsLeftToday,
  DAILY_DISCOVERIES,
  discovery,
  FRAMEWORK_STEPS,
  imposableTechniqueIds,
  lessonOf,
  NOTION_STEPS,
  notionStep,
  type ItemStatus,
  type LevelStep,
  type PathCategory,
  type PathStep,
  planItemReviews,
  type ReviewItem,
  type ReviewState,
  TECHNIQUE_CARD_TYPE,
} from "@talk/engine";
import type { CorpusEntry, NotionPathData, ReviewLogData } from "@talk/shared";

import { messages } from "../../i18n/index.ts";
import { Icon } from "../exercise/Icon.tsx";
import { FrameworkSheet } from "../catalogue/FrameworkSheet.tsx";
import {
  TechniqueIntro,
  type TechniqueLesson,
  TechniqueSheet,
} from "../catalogue/TechniqueSheet.tsx";
import type { ExerciseChoice } from "./Exercise.tsx";
import { stepName } from "./names.ts";
import { NotionRows } from "./NotionRows.tsx";

const t = messages.path;

interface StepPageProps {
  step: PathStep;
  category: PathCategory;
  states: readonly ReviewState[];
  /** What the learner's levels give access to (reviewCatalogue). */
  items: readonly ReviewItem[];
  log: readonly ReviewLogData[];
  corpus: readonly CorpusEntry[];
  notionPaths: readonly NotionPathData[];
  onTrain: (choice: ExerciseChoice) => void;
  onClose: () => void;
  /** What opens a locked step. */
  condition: string;
}

/** A step: what to understand, then the exercises limited to it (T6.3c). */
export function StepPage(props: StepPageProps) {
  const { step, category, states, corpus } = props;
  const lesson =
    step.kind === "technique"
      ? corpus.find((e): e is TechniqueLesson => e.kind === "lesson" && e.target === step.id)
      : undefined;
  const statusOf = (id: string, cardType: string): ItemStatus =>
    states.find((s) => s.itemId === id && s.cardType === cardType)?.status ?? "new";

  return (
    <article aria-labelledby="step-title">
      <div className="panel-head">
        <span className="tag">
          {step.kind === "technique" && lesson && step.state === "to-discover"
            ? t.eyebrow(t.categories[category], step.item.level)
            : t.states[step.state]}
        </span>
        <button type="button" className="quit" aria-label={t.close} onClick={props.onClose}>
          <Icon name="close" />
        </button>
      </div>
      <h2 id="step-title">{stepName(step, category)}</h2>
      {step.state === "locked" ? (
        <p>{props.condition}</p>
      ) : step.kind === "technique" && lesson && step.state === "to-discover" ? (
        <TechniqueIntro technique={step.item} lesson={lesson}>
          <Discovery {...props} />
        </TechniqueIntro>
      ) : (
        <>
          {step.kind === "level" && <Level {...props} step={step} />}
          {step.kind === "technique" && (
            <>
              <Status
                labels={messages.catalogue.status}
                status={statusOf(step.id, TECHNIQUE_CARD_TYPE)}
              />
              <h3>{t.understand}</h3>
              <TechniqueSheet technique={step.item} lesson={lesson} folded />
            </>
          )}
          {step.kind === "framework" && (
            <>
              <Status
                labels={messages.frameworks.status}
                status={statusOf(step.id, FRAMEWORK_STEPS)}
              />
              <h3>{t.understand}</h3>
              <FrameworkSheet framework={step.item} folded />
            </>
          )}
          <Training {...props} />
        </>
      )}
    </article>
  );
}

function Level(props: StepPageProps & { step: LevelStep }) {
  const { step } = props;
  const module = props.category === "figures" ? "figures" : "vocabulaire";
  return (
    <>
      <p className="hint">{t.levelProgress[module](step.seen, step.items.length, step.acquired)}</p>
      <NotionRows {...props} step={step} module={module} />
      {step.introduction !== null && <p>{step.introduction}</p>}
    </>
  );
}

/** The one action of a technique not met yet: its path, begun or taken up again. */
function Discovery(props: StepPageProps) {
  const { step, states, items, notionPaths, onTrain } = props;
  if (step.kind !== "technique") return null;
  const ids = new Set([step.id]);
  const started = notionPaths.some((p) => p.itemId === step.id && notionStep(p.done) !== null);
  const next = discovery({ items, states, now: new Date(), itemIds: ids });
  return (
    <>
      <p>{t.pathSummary(NOTION_STEPS.length)}</p>
      {started || next?.kind === "today" ? (
        <div className="actions">
          <button
            type="button"
            className="button"
            onClick={() => {
              onTrain({ format: "notion", itemId: step.id });
            }}
          >
            {started ? t.resumeNotion : t.discover}
          </button>
        </div>
      ) : (
        next?.kind === "tomorrow" && <p className="hint">{t.discoverTomorrow(DAILY_DISCOVERIES)}</p>
      )}
    </>
  );
}

/** The step's main exercise, its due cards, and a new notion while the day allows one. */
function Training(props: StepPageProps) {
  const { step, category, states, items, log, corpus, notionPaths, onTrain } = props;
  const now = new Date();
  const itemIds = step.kind === "level" ? step.items.map(({ item }) => item.id) : [step.id];
  const ids = new Set(itemIds);
  const fresh = step.state === "to-discover";
  const left = cardsLeftToday(log, now);
  const due = planItemReviews({ items, states, now, limit: left, itemIds: ids }).cards.length;
  const next = discovery({ items, states, now, itemIds: ids });
  // A path left before its end (ADR 0019): it is taken up again, whatever the day allows.
  const started = notionPaths.find(
    (path) =>
      ids.has(path.itemId) && notionStep(path.done) !== null && lessonOf(corpus, path.itemId),
  );

  // A technique's lesson: to do, for one met before it was written, or to read again.
  const taught = step.kind === "technique" && lessonOf(corpus, step.id) !== null;
  const path = notionPaths.find((p) => p.itemId === step.id);
  const lessonChoice: ExerciseChoice | null =
    !taught || fresh || started ? null : { format: path ? "lesson" : "notion", itemId: step.id };

  let main: { label: string; choice: ExerciseChoice; closed: boolean };
  if (step.kind === "technique") {
    main = {
      label: t.formats.imposed,
      choice: { format: "imposed", techniqueId: step.id },
      closed: !imposableTechniqueIds(states, notionPaths).includes(step.id),
    };
  } else if (step.kind === "framework") {
    main = {
      label: t.formats.talk,
      choice: { format: "talk", frameworkId: step.id },
      closed: fresh,
    };
  } else {
    main = {
      label: category === "figures" ? t.formats.guidedProduction : t.formats.production,
      choice: { format: "production", itemIds },
      closed: fresh,
    };
  }

  return (
    <>
      <h3>{t.train}</h3>
      {fresh && <p className="hint">{t.afterDiscovery}</p>}
      {!fresh && step.kind === "technique" && main.closed && (
        <p className="hint">
          {!taught ? t.noLessonYet : path ? t.afterRecognition : t.afterLesson}
        </p>
      )}
      <div className="actions">
        {started && (
          <button
            type="button"
            className="button"
            onClick={() => {
              onTrain({ format: "notion", itemId: started.itemId });
            }}
          >
            {t.resumeNotion}
          </button>
        )}
        {!started && next?.kind === "today" && (
          <button
            type="button"
            className="button"
            onClick={() => {
              const format = lessonOf(corpus, next.itemId) ? "notion" : "discover";
              onTrain({ format, itemId: next.itemId });
            }}
          >
            {fresh || step.kind !== "level"
              ? t.discover
              : t.discoverMore[category === "figures" ? "figures" : "vocabulaire"]}
          </button>
        )}
        {lessonChoice && (
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              onTrain(lessonChoice);
            }}
          >
            {lessonChoice.format === "lesson" ? t.lesson : t.lessonStart}
          </button>
        )}
        <button
          type="button"
          // One primary action: the discovery when it is offered for a step not presented yet.
          className={
            (fresh && next?.kind === "today") || started ? "button button-secondary" : "button"
          }
          disabled={fresh || main.closed}
          onClick={() => {
            onTrain(main.choice);
          }}
        >
          {main.label}
        </button>
        {due > 0 && (
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              onTrain({ format: "step-cards", itemIds });
            }}
          >
            {t.dueCards(t.cards[category], due)}
          </button>
        )}
      </div>
      {!fresh && due === 0 && <p className="hint">{left === 0 ? t.dayCapReached : t.noCardDue}</p>}
      {fresh && next?.kind === "tomorrow" && (
        <p className="hint">{t.discoverTomorrow(DAILY_DISCOVERIES)}</p>
      )}
    </>
  );
}

function Status({ labels, status }: { labels: Record<ItemStatus, string>; status: ItemStatus }) {
  return (
    <p>
      <span className="label">{messages.catalogue.statusLabel} : </span>
      <span className={`badge badge-${status}`}>{labels[status]}</span>
    </p>
  );
}

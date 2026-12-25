import {
  cardsLeftToday,
  type CategoryPath,
  type LevelStep,
  type LevelCondition,
  MAX_REPARTIE_LEVEL,
  type PathCategory,
  type PathStep,
  planReviews,
  repartieConditions,
} from "@talk/engine";
import type { Attempt, CorpusEntry, Profile } from "@talk/shared";
import { type ReactNode, useEffect, useState } from "react";

import { messages } from "../../i18n/index.ts";
import { Icon } from "../exercise/Icon.tsx";
import type { Store } from "../../storage/index.ts";
import { describeCondition } from "../progress/LevelCard.tsx";
import type { ExerciseChoice, ExerciseProps } from "./Exercise.tsx";
import { levelCount, stepName } from "./names.ts";
import { NotionRows } from "./NotionRows.tsx";

const t = messages.path;

interface CategoryPageProps {
  category: PathCategory;
  path: CategoryPath;
  corpus: readonly CorpusEntry[];
  profile: Profile;
  states: ExerciseProps["states"];
  items: ExerciseProps["items"];
  notionPaths: ExerciseProps["notionPaths"];
  log: ExerciseProps["log"];
  store: Pick<Store, "listAttempts">;
  /** False while another view covers the tab. */
  visible: boolean;
  onOpen: (stepId: string) => void;
  onTrain: (choice: ExerciseChoice) => void;
}

/** The step in progress, or what comes next, in one line. */
function currentLine(path: CategoryPath, category: PathCategory): string {
  const { current } = path;
  if (!current) return path.acquired === path.total ? t.allAcquired : t.noCurrent;
  if (current.kind === "level") {
    const module = category === "figures" ? "figures" : "vocabulaire";
    return t.currentLevel(
      current.level,
      t.seen[module](current.seen),
      t.acquired[module](current.acquired),
    );
  }
  const name = stepName(current, category);
  return current.state === "in-progress" ? t.currentStep(name) : t.nextStep(name);
}

/** A vertical path of steps, by level; each closed level says what opens it. */
export function CategoryPage(props: CategoryPageProps) {
  const { category, path, onTrain } = props;
  const inPath = path.steps.map((step) => step.level);
  // Repartie ends on "Maîtrise", a level without a technique of its own.
  const levels = [...new Set(category === "repartie" ? [...inPath, MAX_REPARTIE_LEVEL] : inPath)];
  const formats = [
    ["drill", t.mixedDrill, "bolt"],
    ["joute", t.joute, "duel"],
    ["notebook", t.notebook, "book"],
  ] as const;
  const now = new Date();
  const due = planReviews({
    items: props.items,
    states: props.states,
    now,
    limit: cardsLeftToday(props.log, now),
  }).cards.length;
  const name = t.categories[category];
  const featured = featuredLevel(props);
  const framework = path.steps.find((step) => step.kind === "framework");

  return (
    <section className="cascade" data-halo={category} aria-labelledby="category-title">
      <header>
        <p className="tag">{t.eyebrow(name, featured?.level ?? null)}</p>
        <h2 id="category-title" className="page-title">
          {featured ? stepName(featured, category) : t.headlines[category]}
        </h2>
        {category === "repartie" || category === "structuration" ? (
          <p className="lead">{t.leads[category]}</p>
        ) : (
          featured?.introduction != null && <p className="lead">{featured.introduction}</p>
        )}
      </header>
      <div className="path-summary">
        <progress
          className="path-progress"
          aria-label={t.progressLabel(name)}
          value={path.acquired}
          max={Math.max(path.total, 1)}
        />
        <span className="hint">{t.count(path.acquired, path.total)}</span>
      </div>
      <p className="hint">{currentLine(path, category)}</p>
      {framework && framework.state !== "locked" && framework.state !== "to-discover" && (
        <section className="hero" aria-labelledby="talk-eyebrow">
          <p id="talk-eyebrow" className="overline">
            {t.talkEyebrow(framework.item.name, 60)}
          </p>
          <p className="hero-title">{framework.item.steps.map((s) => s.label).join(", ")}</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              onTrain({ format: "talk", frameworkId: framework.id });
            }}
          >
            <Icon name="mic" />
            {t.startTalk}
          </button>
        </section>
      )}
      {featured && (
        <>
          <NotionRows
            key={featured.id}
            {...props}
            step={featured}
            module={category === "figures" ? "figures" : "vocabulaire"}
          />
          <button
            type="button"
            className="button"
            onClick={() => {
              props.onOpen(featured.id);
            }}
          >
            {t.trainLevel}
          </button>
        </>
      )}
      {category === "repartie" && (
        <div className="path-formats">
          {formats.map(([format, label, icon]) => (
            <button
              key={format}
              type="button"
              className="button button-secondary"
              onClick={() => {
                onTrain({ format });
              }}
            >
              <Icon name={icon} />
              {label}
            </button>
          ))}
        </div>
      )}
      {category === "repartie" && <h3 className="section-title">{t.techniques}</h3>}
      {levels.map((level, i) => (
        <Level
          key={level}
          {...props}
          level={level}
          previous={levels[i - 1] ?? level - 1}
          isNext={level === levels.find((l) => l > props.profile.levels[category])}
        />
      ))}
      {category === "structuration" && inPath.every((level) => level === 1) && (
        <section className="path-level" aria-labelledby="level-upcoming">
          <h3 id="level-upcoming">{t.upcoming}</h3>
          <p className="hint">{t.upcomingHint}</p>
        </section>
      )}
      <button
        type="button"
        className="button button-secondary review-all"
        onClick={() => {
          onTrain({ format: "cards" });
        }}
      >
        {t.reviewAll(due)}
      </button>
    </section>
  );
}

/** The level of words or figures under way: the current one, else the highest open. */
function featuredLevel({ category, path, profile }: CategoryPageProps): LevelStep | null {
  if (category !== "vocabulaire" && category !== "figures") return null;
  const open = path.steps.filter(
    (step): step is LevelStep => step.kind === "level" && step.level <= profile.levels[category],
  );
  return open.find((step) => step.id === path.current?.id) ?? open.at(-1) ?? null;
}

function Hint({ text }: { text: string }) {
  return <p className="hint">{text}</p>;
}

function Level({
  level,
  previous,
  isNext,
  ...props
}: CategoryPageProps & { level: number; previous: number; isNext: boolean }) {
  const { category, path, profile, onOpen } = props;
  const open = level <= profile.levels[category];
  const steps = path.steps.filter((step) => step.level === level);
  const id = `level-${String(level)}`;
  const [unfolded, setUnfolded] = useState(false);
  const name = category === "repartie" ? t.repartieLevels[level] : undefined;

  let condition: ReactNode = null;
  if (!open) {
    if (!isNext) condition = <Hint text={t.opensAfter(previous)} />;
    else if (category === "repartie") condition = <RepartieConditions {...props} />;
    else condition = <Hint text={t.opensWhenPresented(previous)} />;
  } else if (steps.length === 0) {
    condition = <Hint text={messages.level.content[level] ?? ""} />;
  }

  const rows = (
    <ol className="path">
      {steps.map((step) => (
        <li key={step.id}>
          <StepRow step={step} category={category} corpus={props.corpus} onOpen={onOpen} />
        </li>
      ))}
    </ol>
  );
  const title = `${t.level(level)}${name ? ` · ${name}` : ""}`;
  // A level with nothing left to acquire folds to one line.
  const done = open && steps.length > 0 && steps.every((step) => step.state === "acquired");

  return (
    <section className="path-level" aria-labelledby={id}>
      {done ? (
        <>
          <h3 id={id} className="visually-hidden">
            {title}
          </h3>
          <button
            type="button"
            className="level-done"
            aria-expanded={unfolded}
            onClick={() => {
              setUnfolded(!unfolded);
            }}
          >
            <span className="path-mark" aria-hidden="true">
              <Icon name="check" />
            </span>
            <span className="path-body">
              <span className="path-name">{title}</span>
              <span className="path-state">{t.levelAcquired(steps.length)}</span>
            </span>
            <span className="hint">{unfolded ? t.hide : t.show}</span>
          </button>
          {unfolded && rows}
        </>
      ) : (
        <>
          <h3 id={id}>{title}</h3>
          {condition}
          {rows}
        </>
      )}
    </section>
  );
}

function StepRow({
  step,
  category,
  corpus,
  onOpen,
}: {
  step: PathStep;
  category: PathCategory;
  corpus: readonly CorpusEntry[];
  onOpen: (stepId: string) => void;
}) {
  // A level shows its condition once; a framework's is the step's own.
  const requires = step.kind === "technique" ? step.item.requires : undefined;
  const framework = corpus.find((entry) => entry.id === requires);
  const count = levelCount(step, category);
  return (
    <button
      type="button"
      className={`path-step path-step-${step.state}`}
      onClick={() => {
        onOpen(step.id);
      }}
    >
      <span aria-hidden="true" className="path-mark">
        {/* A level bears its number, a technique its initial; the state is written beside it. */}
        {step.state === "acquired" ? (
          <Icon name="check" />
        ) : step.state === "locked" ? (
          <Icon name="lock" />
        ) : step.kind === "level" ? (
          step.level
        ) : (
          step.item.name.charAt(0)
        )}
      </span>
      <span className="path-body">
        <span className="path-name">{stepName(step, category)}</span>
        <span className="path-state">
          {count === null ? t.states[step.state] : `${t.states[step.state]} · ${count}`}
        </span>
        {step.state === "locked" && framework?.kind === "framework" && (
          <span className="path-state">{t.requires(framework.name)}</span>
        )}
      </span>
      <Icon name="next" />
    </button>
  );
}

/** F-24: what opens the next repartie level, and where the learner stands. */
function RepartieConditions({ corpus, profile, states, store, visible }: CategoryPageProps) {
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  useEffect(() => {
    // An answer may have been evaluated from the history since the page was left.
    if (!visible) return;
    void store
      .listAttempts()
      .then(setAttempts)
      .catch((error: unknown) => {
        console.error("Could not read the attempts", error);
      });
  }, [store, visible]);
  if (!attempts) return null;
  const conditions: LevelCondition[] = repartieConditions({
    corpus,
    level: profile.levels.repartie,
    attempts,
    states,
    since: profile.repartieLevelSince,
  });
  return (
    <>
      <Hint text={messages.level.toOpen(profile.levels.repartie + 1)} />
      <ul className="hint">
        {conditions.map((condition) => (
          <li key={condition.kind}>
            {describeCondition(condition)}
            {condition.met && <span className="badge">{messages.level.met}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}

import {
  cardsLeftToday,
  type CategoryPath,
  type LevelCondition,
  MAX_REPARTIE_LEVEL,
  type PathCategory,
  type PathStep,
  planReviews,
  repartieConditions,
} from "@talk/engine";
import type { Attempt, CorpusEntry, Profile } from "@talk/shared";
import { useEffect, useRef, useState } from "react";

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
  log: ExerciseProps["log"];
  store: Pick<Store, "listAttempts">;
  /** False while another view covers the tab. */
  visible: boolean;
  onOpenLevel: (level: number) => void;
  onTrain: (choice: ExerciseChoice) => void;
}

/** A category shows its levels only (ADR 0021): their elements come by opening one. */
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
  const framework = path.steps.find((step) => step.kind === "framework");

  return (
    <section className="cascade" data-halo={category} aria-labelledby="category-title">
      <header>
        <p className="tag">{t.categories[category]}</p>
        <h2 id="category-title" className="page-title">
          {t.headlines[category]}
        </h2>
        <p className="lead">{t.leads[category]}</p>
      </header>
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
      <ol className="levels">
        {levels.map((level, i) => (
          <li key={level}>
            <LevelCard
              {...props}
              level={level}
              previous={levels[i - 1] ?? level - 1}
              isNext={level === levels.find((l) => l > props.profile.levels[category])}
            />
          </li>
        ))}
        {category === "structuration" && inPath.every((level) => level === 1) && (
          <li>
            <section className="level" aria-labelledby="level-upcoming">
              <span className="path-body">
                <span id="level-upcoming" className="tag">
                  {t.upcoming}
                </span>
                <span className="path-state">{t.upcomingHint}</span>
              </span>
            </section>
          </li>
        )}
      </ol>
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

/** What a level is called: its own name, or what it holds. */
function levelTitle(category: PathCategory, level: number, steps: readonly PathStep[]): string {
  if (category === "repartie") return t.repartieLevels[level] ?? t.level(level);
  return steps.map((step) => stepName(step, category)).join(", ");
}

/** How far a level has come, counted in what it holds. */
function levelCounts(steps: readonly PathStep[]): { acquired: number; total: number } {
  const [first] = steps;
  if (first?.kind === "level") return { acquired: first.acquired, total: first.items.length };
  return { acquired: steps.filter((s) => s.state === "acquired").length, total: steps.length };
}

function LevelCard({
  level,
  previous,
  isNext,
  ...props
}: CategoryPageProps & { level: number; previous: number; isNext: boolean }) {
  const { category, path, profile, onOpenLevel } = props;
  const open = level <= profile.levels[category];
  const steps = path.steps.filter((step) => step.level === level);
  const { acquired, total } = levelCounts(steps);
  const done = open && total > 0 && acquired === total;
  // The next repartie level says what opens it under its card (F-24).
  const conditions = !open && isNext && category === "repartie";

  let status: string | null = null;
  if (!open && !conditions) {
    status = isNext ? t.opensWhenPresented(previous) : t.opensAfter(previous);
  } else if (open) {
    status =
      total === 0
        ? (messages.level.content[level] ?? "")
        : t.levelStatus[category](acquired, total);
  }

  return (
    <>
      <button
        type="button"
        className="level"
        disabled={!open || total === 0}
        onClick={() => {
          onOpenLevel(level);
        }}
      >
        <span className="path-body">
          <span className="tag">{t.level(level)}</span>
          {total > 0 && <span className="path-name">{levelTitle(category, level, steps)}</span>}
          {total === 0 && <span className="path-name">{t.repartieLevels[level]}</span>}
          {status !== null && <span className="path-state">{status}</span>}
          {open && total > 0 && (
            <progress className="path-progress" aria-hidden="true" value={acquired} max={total} />
          )}
        </span>
        {done && <Icon name="check" />}
        <Icon name={open && total > 0 ? "next" : "lock"} />
      </button>
      {conditions && <RepartieConditions {...props} />}
    </>
  );
}

interface LevelPageProps {
  category: PathCategory;
  level: number;
  path: CategoryPath;
  corpus: readonly CorpusEntry[];
  states: ExerciseProps["states"];
  items: ExerciseProps["items"];
  notionPaths: ExerciseProps["notionPaths"];
  onBack: () => void;
  onOpen: (stepId: string) => void;
  onTrain: (choice: ExerciseChoice) => void;
}

/** One level, opened: its words or figures, or its techniques or framework. */
export function LevelPage(props: LevelPageProps) {
  const { category, level, corpus, onOpen } = props;
  const steps = props.path.steps.filter((step) => step.level === level);
  const [first] = steps;
  // The card that opened the page is gone: the keyboard goes on from the way back.
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section className="cascade" data-halo={category} aria-labelledby="path-level-title">
      <button
        ref={back}
        type="button"
        className="back level-back"
        aria-label={t.backToLevels}
        onClick={props.onBack}
      >
        <Icon name="back" />
      </button>
      <header>
        <p className="tag">{t.eyebrow(t.categories[category], level)}</p>
        <h2 id="path-level-title" className="page-title">
          {levelTitle(category, level, steps)}
        </h2>
        {first?.kind === "level" && first.introduction !== null && (
          <p className="lead">{first.introduction}</p>
        )}
      </header>
      {first?.kind === "level" ? (
        <>
          <p className="hint">
            {t.levelProgress[category === "figures" ? "figures" : "vocabulaire"](
              first.seen,
              first.items.length,
              first.acquired,
            )}
          </p>
          <NotionRows
            {...props}
            step={first}
            module={category === "figures" ? "figures" : "vocabulaire"}
          />
          <button
            type="button"
            className="button"
            onClick={() => {
              onOpen(first.id);
            }}
          >
            {t.trainLevel}
          </button>
        </>
      ) : (
        <ol className="path" aria-label={t.level(level)}>
          {steps.map((step) => (
            <li key={step.id}>
              <StepRow step={step} category={category} corpus={corpus} onOpen={onOpen} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Hint({ text }: { text: string }) {
  return <p className="hint">{text}</p>;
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

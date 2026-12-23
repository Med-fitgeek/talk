import {
  type CategoryPath,
  type LevelCondition,
  MAX_REPARTIE_LEVEL,
  type PathCategory,
  type PathStep,
  repartieConditions,
} from "@talk/engine";
import type { Attempt, CorpusEntry, Profile } from "@talk/shared";
import { type ReactNode, useEffect, useState } from "react";

import { messages } from "../../i18n/index.ts";
import type { Store } from "../../storage/index.ts";
import { describeCondition } from "../progress/LevelCard.tsx";
import type { ExerciseChoice, ExerciseProps } from "./Exercise.tsx";
import { stepName } from "./names.ts";

const t = messages.path;

interface CategoryPageProps {
  category: PathCategory;
  path: CategoryPath;
  corpus: readonly CorpusEntry[];
  profile: Profile;
  states: ExerciseProps["states"];
  store: Pick<Store, "listAttempts">;
  /** False while another view covers the tab. */
  visible: boolean;
  onOpen: (stepId: string) => void;
  onTrain: (choice: ExerciseChoice) => void;
}

/** A vertical path of steps, by level; each closed level says what opens it. */
export function CategoryPage(props: CategoryPageProps) {
  const { category, path, onTrain } = props;
  const inPath = path.steps.map((step) => step.level);
  // Repartie ends on "Maîtrise", a level without a technique of its own.
  const levels = [...new Set(category === "repartie" ? [...inPath, MAX_REPARTIE_LEVEL] : inPath)];
  const formats = [
    ["drill", t.mixedDrill],
    ["joute", t.joute],
    ["notebook", t.notebook],
  ] as const;

  return (
    <section aria-labelledby="category-title">
      <h2 id="category-title" className="page-title">
        {t.categories[category]}
      </h2>
      {category === "repartie" && (
        <div className="path-formats">
          {formats.map(([format, label]) => (
            <button
              key={format}
              type="button"
              className="button button-secondary"
              onClick={() => {
                onTrain({ module: "repartie", format });
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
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
    </section>
  );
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
  const name = category === "repartie" ? t.repartieLevels[level] : undefined;

  let condition: ReactNode = null;
  if (!open) {
    if (!isNext) condition = <p className="hint">{t.opensAfter(previous)}</p>;
    else if (category === "repartie") condition = <RepartieConditions {...props} />;
    else condition = <p className="hint">{t.opensWhenPresented(previous)}</p>;
  } else if (steps.length === 0) {
    condition = <p className="hint">{messages.level.content[level]}</p>;
  }

  return (
    <section className="path-level" aria-labelledby={id}>
      <h3 id={id}>
        {t.level(level)}
        {name && ` · ${name}`}
      </h3>
      {condition}
      <ol className="path">
        {steps.map((step, i) => (
          <li key={step.id}>
            <StepRow
              step={step}
              number={i + 1}
              category={category}
              corpus={props.corpus}
              onOpen={onOpen}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

function StepRow({
  step,
  number,
  category,
  corpus,
  onOpen,
}: {
  step: PathStep;
  number: number;
  category: PathCategory;
  corpus: readonly CorpusEntry[];
  onOpen: (stepId: string) => void;
}) {
  // A level shows its condition once; a framework's is the step's own.
  const requires = step.kind === "technique" ? step.item.requires : undefined;
  const framework = corpus.find((entry) => entry.id === requires);
  return (
    <button
      type="button"
      className={`path-step path-step-${step.state}`}
      disabled={step.state === "locked"}
      onClick={() => {
        onOpen(step.id);
      }}
    >
      <span aria-hidden="true" className="path-mark">
        {step.state === "acquired" ? t.acquiredMark : number}
      </span>
      <span className="path-body">
        <span className="path-name">{stepName(step, category)}</span>
        <span className="path-state">{t.states[step.state]}</span>
        {step.state === "locked" && framework?.kind === "framework" && (
          <span className="path-state">{t.requires(framework.name)}</span>
        )}
      </span>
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
      <p className="hint">{messages.level.toOpen(profile.levels.repartie + 1)}</p>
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

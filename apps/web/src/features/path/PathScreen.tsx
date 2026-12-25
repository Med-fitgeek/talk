// T6.3b, T7.5: the "Parcours" tab (specs/docs/parcours.md): one page per category, the last one
// consulted first; a step opens a panel over its path, from which its exercises are reached.
import {
  type CategoryPath,
  learningPaths,
  PATH_CATEGORIES,
  type PathCategory,
  type PathStep,
} from "@talk/engine";
import { useLayoutEffect, useRef, useState } from "react";

import { messages } from "../../i18n/index.ts";
import { ExerciseFrame } from "../exercise/ExerciseFrame.tsx";
import { Icon, type IconName } from "../exercise/Icon.tsx";
import { NotionScreen } from "../notion/NotionScreen.tsx";
import { CategoryPage, LevelPage } from "./CategoryPage.tsx";
import { Exercise, type ExerciseChoice, type ExerciseProps } from "./Exercise.tsx";
import { stepName } from "./names.ts";
import { StepPage } from "./StepPage.tsx";
import { StepPanel } from "./StepPanel.tsx";

const t = messages.path;

const ICONS: Record<PathCategory, IconName> = {
  repartie: "bolt",
  structuration: "frame",
  vocabulaire: "book",
  figures: "quill",
};

/** A preference of this device: not part of the learner's data. */
const LAST_CATEGORY = "talk.path.category";

function lastCategory(): PathCategory {
  const stored = localStorage.getItem(LAST_CATEGORY);
  return PATH_CATEGORIES.find((category) => category === stored) ?? "repartie";
}

/** What opens a locked step: its framework, or the level before its own. */
function lockedCondition(step: PathStep, path: CategoryPath, props: ExerciseProps): string {
  const requires = step.kind === "technique" ? step.item.requires : undefined;
  const framework = props.corpus.find((entry) => entry.id === requires);
  if (framework?.kind === "framework") return t.requires(framework.name);
  const previous = Math.max(1, ...path.steps.map((s) => s.level).filter((l) => l < step.level));
  return t.opensAfter(previous);
}

export function PathScreen({
  visible = true,
  shortcut = null,
  ...props
}: ExerciseProps & {
  visible?: boolean;
  /** An exercise of repartie asked from the home view. */
  shortcut?: ExerciseChoice | null;
}) {
  const [category, setCategory] = useState(() => (shortcut ? "repartie" : lastCategory()));
  const [stepId, setStepId] = useState<string | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [choice, setChoice] = useState<ExerciseChoice | null>(shortcut);
  /** Where the path was when an exercise was opened from it. */
  const scroll = useRef(0);
  const paths = learningPaths({
    corpus: props.corpus,
    states: props.states,
    levels: props.profile.levels,
  });
  const step = paths[category].steps.find((s) => s.id === stepId);

  useLayoutEffect(() => {
    window.scrollTo(0, choice ? 0 : scroll.current);
  }, [choice]);

  function train(next: ExerciseChoice) {
    scroll.current = window.scrollY;
    setChoice(next);
  }

  function back() {
    setChoice(null);
  }

  function show(next: PathCategory) {
    localStorage.setItem(LAST_CATEGORY, next);
    setCategory(next);
    window.scrollTo(0, 0);
  }

  function showLevel(next: number | null) {
    setLevel(next);
    window.scrollTo(0, 0);
  }

  if (choice?.format === "notion" || choice?.format === "lesson") {
    return (
      <NotionScreen
        corpus={props.corpus}
        itemId={choice.itemId}
        lessonOnly={choice.format === "lesson"}
        paths={props.notionPaths}
        states={props.states}
        level={props.profile.levels.repartie}
        unlocked={props.unlocked}
        answerMode={props.profile.defaultAnswerMode}
        onAnswerModeChange={props.onAnswerModeChange}
        store={props.store}
        onProgress={props.onNotionProgress}
        onProduction={props.onProduction}
        onQuit={back}
        onFinished={back}
      />
    );
  }

  if (choice) {
    const label = t.back(step ? stepName(step, category) : t.categories[category]);
    // The notebook is a list; only its drills are exercises.
    if (choice.format !== "notebook") {
      return (
        <ExerciseFrame quitLabel={label} onQuit={back}>
          <Exercise choice={choice} {...props} />
        </ExerciseFrame>
      );
    }
    return (
      <>
        <button type="button" className="button button-secondary back" onClick={back}>
          {label}
        </button>
        <Exercise choice={choice} {...props} />
      </>
    );
  }

  return (
    <>
      {level === null ? (
        <>
          <nav className="rubrics" aria-label={t.categoriesLabel}>
            {PATH_CATEGORIES.map((other) => (
              <button
                key={other}
                type="button"
                data-rubric={other}
                aria-pressed={other === category}
                onClick={() => {
                  show(other);
                }}
              >
                <Icon name={ICONS[other]} />
                {t.categories[other]}
              </button>
            ))}
          </nav>
          <CategoryPage
            key={category}
            category={category}
            path={paths[category]}
            corpus={props.corpus}
            profile={props.profile}
            states={props.states}
            items={props.items}
            log={props.log}
            store={props.store}
            visible={visible}
            onOpenLevel={showLevel}
            onTrain={train}
          />
        </>
      ) : (
        <LevelPage
          category={category}
          level={level}
          path={paths[category]}
          corpus={props.corpus}
          states={props.states}
          items={props.items}
          notionPaths={props.notionPaths}
          onBack={() => {
            showLevel(null);
          }}
          onOpen={setStepId}
          onTrain={train}
        />
      )}
      {step && (
        <StepPanel
          labelledBy="step-title"
          onClose={() => {
            setStepId(null);
          }}
        >
          <StepPage
            step={step}
            condition={lockedCondition(step, paths[category], props)}
            category={category}
            states={props.states}
            items={props.items}
            log={props.log}
            corpus={props.corpus}
            notionPaths={props.notionPaths}
            onTrain={train}
            onClose={() => {
              setStepId(null);
            }}
          />
        </StepPanel>
      )}
    </>
  );
}

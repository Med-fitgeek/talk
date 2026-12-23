// T6.3b: the "Parcours" tab (specs/docs/parcours.md): the four categories, the path of each one,
// and a page for each step, from which the exercises are reached.
import {
  cardsLeftToday,
  type CategoryPath,
  learningPaths,
  type LearningPaths,
  PATH_CATEGORIES,
  type PathCategory,
  type PathStep,
  planReviews,
} from "@talk/engine";
import { useLayoutEffect, useRef, useState } from "react";

import { messages } from "../../i18n/index.ts";
import { ExerciseFrame } from "../exercise/ExerciseFrame.tsx";
import { CategoryPage } from "./CategoryPage.tsx";
import { Exercise, type ExerciseChoice, type ExerciseProps } from "./Exercise.tsx";
import { stepName } from "./names.ts";
import { StepPage } from "./StepPage.tsx";

const t = messages.path;

type Page =
  | { kind: "home" }
  | { kind: "category"; category: PathCategory }
  | { kind: "step"; category: PathCategory; stepId: string }
  | { kind: "exercise"; choice: ExerciseChoice };

export function PathScreen({ visible = true, ...props }: ExerciseProps & { visible?: boolean }) {
  // The pages opened from the home page, each with the scroll position of the one it left.
  const [trail, setTrail] = useState<{ page: Page; from: number }[]>([]);
  const scroll = useRef(0);
  const page: Page = trail.at(-1)?.page ?? { kind: "home" };
  const previous: Page = trail.at(-2)?.page ?? { kind: "home" };
  const paths = learningPaths({
    corpus: props.corpus,
    states: props.states,
    levels: props.profile.levels,
  });

  useLayoutEffect(() => {
    window.scrollTo(0, scroll.current);
  }, [trail.length]);

  function open(next: Page) {
    const from = window.scrollY;
    scroll.current = 0;
    setTrail((current) => [...current, { page: next, from }]);
  }

  function back() {
    scroll.current = trail.at(-1)?.from ?? 0;
    setTrail((current) => current.slice(0, -1));
  }

  const train = (choice: ExerciseChoice) => {
    open({ kind: "exercise", choice });
  };

  if (page.kind === "home") {
    return (
      <Home
        {...props}
        paths={paths}
        onReviewAll={() => {
          train({ format: "cards" });
        }}
        onOpen={(category) => {
          open({ kind: "category", category });
        }}
      />
    );
  }

  // The notebook is a list; only its drills are exercises.
  if (page.kind === "exercise" && page.choice.format !== "notebook") {
    return (
      <ExerciseFrame quitLabel={backLabel(previous, paths)} onQuit={back}>
        <Exercise choice={page.choice} {...props} />
      </ExerciseFrame>
    );
  }

  return (
    <>
      <button type="button" className="button button-secondary back" onClick={back}>
        {backLabel(previous, paths)}
      </button>
      {page.kind === "exercise" && <Exercise choice={page.choice} {...props} />}
      {page.kind === "category" && (
        <CategoryPage
          category={page.category}
          path={paths[page.category]}
          corpus={props.corpus}
          profile={props.profile}
          states={props.states}
          store={props.store}
          visible={visible}
          onOpen={(stepId) => {
            open({ kind: "step", category: page.category, stepId });
          }}
          onTrain={train}
        />
      )}
      {page.kind === "step" && (
        <Step
          step={paths[page.category].steps.find((s) => s.id === page.stepId)}
          category={page.category}
          states={props.states}
          items={props.items}
          log={props.log}
          onTrain={train}
        />
      )}
    </>
  );
}

function Step({
  step,
  ...rest
}: Omit<Parameters<typeof StepPage>[0], "step"> & { step: PathStep | undefined }) {
  return step ? <StepPage step={step} {...rest} /> : null;
}

/** An exercise is opened from a category or a step page: the way back names it. */
function backLabel(previous: Page, paths: LearningPaths): string {
  if (previous.kind === "category") return t.back(t.categories[previous.category]);
  if (previous.kind === "step") {
    const step = paths[previous.category].steps.find((s) => s.id === previous.stepId);
    if (step) return t.back(stepName(step, previous.category));
  }
  return t.home;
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

function Home({
  paths,
  items,
  states,
  log,
  onReviewAll,
  onOpen,
}: ExerciseProps & {
  paths: LearningPaths;
  onReviewAll: () => void;
  onOpen: (category: PathCategory) => void;
}) {
  const now = new Date();
  const due = planReviews({ items, states, now, limit: cardsLeftToday(log, now) }).cards.length;
  return (
    <section aria-labelledby="path-title">
      <h2 id="path-title" className="page-title">
        {t.title}
      </h2>
      <button type="button" className="button" onClick={onReviewAll}>
        {t.reviewAll(due)}
      </button>
      {PATH_CATEGORIES.map((category) => {
        const path: CategoryPath = paths[category];
        const name = t.categories[category];
        return (
          <button
            key={category}
            type="button"
            className="card category-row"
            onClick={() => {
              onOpen(category);
            }}
          >
            <span className="category-head">
              <span className="category-name">{name}</span>
              <span className="hint">{t.count(path.acquired, path.total)}</span>
            </span>
            <progress
              className="path-progress"
              aria-label={t.progressLabel(name)}
              value={path.acquired}
              max={Math.max(path.total, 1)}
            />
            <span className="hint">{currentLine(path, category)}</span>
          </button>
        );
      })}
    </section>
  );
}

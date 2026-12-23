// T6.3a: the states of the steps of the learning paths, and each path's progress
// (specs/docs/parcours.md). Derived from the stored cards and levels: nothing new is stored.
import type { CorpusEntry, ModuleId, Profile } from "@talk/shared";

import { EXAMPLE_TO_FIGURE } from "./figure-review.ts";
import { FRAMEWORK_STEPS } from "./framework-review.ts";
import type { ItemStatus, ReviewState } from "./review.ts";
import { TECHNIQUE_CARD_TYPE } from "./technique-review.ts";
import { isTechniqueAvailable, unlockedTechniqueIds } from "./unlock.ts";
import { DEFINITION_TO_WORD } from "./word-review.ts";

type Entry<K extends CorpusEntry["kind"]> = Extract<CorpusEntry, { kind: K }>;

/** In the order of the home page. */
export const PATH_CATEGORIES = [
  "repartie",
  "structuration",
  "vocabulaire",
  "figures",
] as const satisfies readonly ModuleId[];
export type PathCategory = (typeof PATH_CATEGORIES)[number];

export type StepState = "locked" | "to-discover" | "in-progress" | "acquired";

export type PathStateInput = Pick<
  ReviewState,
  "itemId" | "cardType" | "status" | "firstReviewedAt"
>;

interface Step {
  /** The item's id, or "<category>.<level>" for the step of a level. */
  id: string;
  level: number;
  state: StepState;
}

export interface TechniqueStep extends Step {
  kind: "technique";
  item: Entry<"technique">;
}

export interface FrameworkStep extends Step {
  kind: "framework";
  item: Entry<"framework">;
}

export interface LevelStep extends Step {
  kind: "level";
  items: { item: Entry<"word"> | Entry<"figure">; status: ItemStatus }[];
  /** Items presented by one of their cards. */
  seen: number;
  acquired: number;
  /** The corpus text that presents the level; null when the level has none. */
  introduction: string | null;
}

export type PathStep = TechniqueStep | FrameworkStep | LevelStep;

export interface CategoryPath<S extends PathStep = PathStep> {
  /** By level, then order of introduction. */
  steps: S[];
  /** Steps acquired, out of all of them. */
  acquired: number;
  total: number;
  /** The step in progress, else the first one to discover; null when neither is left. */
  current: S | null;
}

export interface LearningPaths {
  repartie: CategoryPath<TechniqueStep>;
  structuration: CategoryPath<FrameworkStep>;
  vocabulaire: CategoryPath<LevelStep>;
  figures: CategoryPath<LevelStep>;
}

export interface LearningPathsInput {
  corpus: readonly CorpusEntry[];
  states: readonly PathStateInput[];
  levels: Profile["levels"];
}

export function learningPaths({ corpus, states, levels }: LearningPathsInput): LearningPaths {
  const statusOf = (itemId: string, cardType: string) =>
    states.find((s) => s.itemId === itemId && s.cardType === cardType)?.status;
  const presented = new Set(states.filter((s) => s.firstReviewedAt !== null).map((s) => s.itemId));
  const validated = corpus.filter((entry) => entry.status === "validated");
  const unlocked = unlockedTechniqueIds(corpus, states);

  const itemState = (id: string, cardType: string, open: boolean): StepState => {
    if (!open) return "locked";
    if (!presented.has(id)) return "to-discover";
    return statusOf(id, cardType) === "acquired" ? "acquired" : "in-progress";
  };

  const techniques = validated
    .filter(
      (entry): entry is Entry<"technique"> =>
        entry.kind === "technique" && entry.module === "repartie",
    )
    .sort((a, b) => a.level - b.level || a.order - b.order)
    .map((item): TechniqueStep => {
      const open = isTechniqueAvailable(item, levels.repartie, unlocked);
      const state = itemState(item.id, TECHNIQUE_CARD_TYPE, open);
      return { kind: "technique", id: item.id, level: item.level, state, item };
    });

  const frameworks = validated
    .filter((entry): entry is Entry<"framework"> => entry.kind === "framework")
    .sort((a, b) => a.level - b.level || a.order - b.order)
    .map((item): FrameworkStep => {
      const open = item.level <= levels.structuration;
      const state = itemState(item.id, FRAMEWORK_STEPS, open);
      return { kind: "framework", id: item.id, level: item.level, state, item };
    });

  /** One step per level that has items. */
  const byLevel = (module: "vocabulaire" | "figures"): LevelStep[] => {
    const items = validated
      .filter(
        (entry): entry is Entry<"word"> | Entry<"figure"> =>
          (entry.kind === "word" || entry.kind === "figure") && entry.module === module,
      )
      .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));
    return [...new Set(items.map((item) => item.level))].map((level) => {
      const ofLevel = items
        .filter((item) => item.level === level)
        .map((item) => {
          // Productions are recorded on the card that asks for the name (ADR 0010).
          const cardType = item.kind === "word" ? DEFINITION_TO_WORD : EXAMPLE_TO_FIGURE;
          const unrecorded = presented.has(item.id) ? "learning" : "new";
          return { item, status: statusOf(item.id, cardType) ?? unrecorded };
        });
      const seen = ofLevel.filter(({ item }) => presented.has(item.id)).length;
      const acquired = ofLevel.filter(({ status }) => status === "acquired").length;
      let state: StepState = "in-progress";
      if (level > levels[module]) state = "locked";
      else if (acquired === ofLevel.length) state = "acquired";
      else if (seen === 0) state = "to-discover";
      const id = `${module}.${String(level)}`;
      const intro = validated.find(
        (entry): entry is Entry<"introduction"> =>
          entry.kind === "introduction" && entry.module === module && entry.level === level,
      );
      const introduction = intro?.text ?? null;
      return { kind: "level", id, level, state, items: ofLevel, seen, acquired, introduction };
    });
  };

  return {
    repartie: pathOf(techniques),
    structuration: pathOf(frameworks),
    vocabulaire: pathOf(byLevel("vocabulaire")),
    figures: pathOf(byLevel("figures")),
  };
}

function pathOf<S extends PathStep>(steps: S[]): CategoryPath<S> {
  const first = (state: StepState) => steps.find((step) => step.state === state);
  return {
    steps,
    acquired: steps.filter((step) => step.state === "acquired").length,
    total: steps.length,
    current: first("in-progress") ?? first("to-discover") ?? null,
  };
}

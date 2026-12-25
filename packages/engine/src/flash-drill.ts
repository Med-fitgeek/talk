import type { CorpusEntry, EscalierEntry, FigureItemCard } from "@talk/shared";

import { notebookVariants, notebookWeights } from "./notebook.ts";
import { drawSetting } from "./setting.ts";
import { isTechniqueAvailable } from "./unlock.ts";

type ScenarioEntry = Extract<CorpusEntry, { kind: "scenario" }>;
type TechniqueEntry = Extract<CorpusEntry, { kind: "technique" }>;
type FrameworkEntry = Extract<CorpusEntry, { kind: "framework" }>;

export interface FlashDrill {
  scenario: ScenarioEntry;
  /** Chrono of the answer (F-20, specs/docs/modules/01-repartie.md, "Roadmap par niveaux"). */
  timeLimitSeconds: number;
  /** Techniques the learner's level gives access to; the evaluator's model answers use these. */
  techniques: TechniqueEntry[];
  /** "Drill à technique imposée" (01-repartie.md); null for a plain flash drill. */
  imposedTechniqueId: string | null;
  /** The framework the imposed technique requires (F-32): the drill then asks for a short one. */
  imposedFramework: FrameworkEntry | null;
  /** The figure the reply must use, in a notion's path (ADR 0019); none otherwise. */
  imposedFigure?: FigureItemCard;
}

export interface PickFlashDrillInput {
  corpus: readonly CorpusEntry[];
  /** The learner's current repartie level. */
  level: number;
  /** Scenarios used recently, to avoid repeating them while others remain. */
  recentScenarioIds: readonly string[];
  /** Techniques the learner has recognized in review (F-22, ADR 0010); none by default. */
  imposableTechniqueIds?: readonly string[];
  /** Techniques opened by their framework (unlockedTechniqueIds); none by default. */
  unlockedTechniqueIds?: ReadonlySet<string>;
  /** The "drill à technique imposée" asked for: always impose one, or offer no drill. */
  imposeTechnique?: boolean;
  /** The learner's notebook: its variants join the rotation, whatever the level (F-23). */
  notebook?: readonly EscalierEntry[];
  /** Needed with `notebook`, to favour the entries of the week. */
  now?: Date;
  /** Returns a number in [0, 1), like Math.random. */
  random: () => number;
}

/** F-20: the next flash drill. Returns null when no scenario is available. */
export function pickFlashDrill({
  corpus,
  level,
  recentScenarioIds,
  imposableTechniqueIds = [],
  unlockedTechniqueIds = new Set(),
  imposeTechnique = false,
  notebook = [],
  now = new Date(0),
  random,
}: PickFlashDrillInput): FlashDrill | null {
  const repartie = corpus.filter(
    (entry) => entry.module === "repartie" && entry.status === "validated",
  );
  const scenarios = [
    ...repartie.filter(
      (entry): entry is ScenarioEntry =>
        // A scenario with a form is reserved for a test (ADR 0012).
        // Every level: the register is no longer unlocked by level (ADR 0019).
        entry.kind === "scenario" && entry.form === undefined,
    ),
    ...notebookVariants(notebook),
  ];
  const techniques = repartie.filter(
    (entry): entry is TechniqueEntry =>
      entry.kind === "technique" && isTechniqueAvailable(entry, level, unlockedTechniqueIds),
  );
  const usable = imposeTechnique
    ? scenarios.filter(
        (entry) => candidatesFor(entry, techniques, imposableTechniqueIds).length > 0,
      )
    : scenarios;
  const side = drawSetting(usable, random);
  const fresh = side.filter((entry) => !recentScenarioIds.includes(entry.id));
  const pool = fresh.length > 0 ? fresh : side;
  const scenario = draw(pool, notebookWeights(notebook, now), random);
  if (!scenario) return null;
  const imposedTechniqueId = pickImposedTechnique(
    scenario,
    techniques,
    imposableTechniqueIds,
    random,
    imposeTechnique ? 1 : IMPOSED_TECHNIQUE_SHARE,
  );
  const required = techniques.find((t) => t.id === imposedTechniqueId)?.requires;
  const imposedFramework =
    corpus.find(
      (entry): entry is FrameworkEntry => entry.kind === "framework" && entry.id === required,
    ) ?? null;
  return {
    scenario,
    timeLimitSeconds: drillTimeLimitSeconds(level),
    techniques,
    imposedTechniqueId,
    imposedFramework,
  };
}

/** One of the pool, each in proportion of its weight (1 unless said). */
function draw(
  pool: readonly ScenarioEntry[],
  weights: ReadonlyMap<string, number>,
  random: () => number,
): ScenarioEntry | undefined {
  const weightOf = (entry: ScenarioEntry) => weights.get(entry.id) ?? 1;
  let left = random() * pool.reduce((sum, entry) => sum + weightOf(entry), 0);
  return pool.find((entry) => (left -= weightOf(entry)) < 0);
}

/** Level 1: 20 s; from level 2 ("Pression") on: 15 s. The optional 10 s of level 4 is not used yet. */
export function drillTimeLimitSeconds(level: number): number {
  return level <= 1 ? 20 : 15;
}

/** Share of drills that impose a technique when one can be imposed; to calibrate after two weeks. */
export const IMPOSED_TECHNIQUE_SHARE = 0.5;

/** The techniques a scenario suggests that the learner has recognized. */
function candidatesFor(
  scenario: ScenarioEntry,
  techniques: readonly TechniqueEntry[],
  imposable: readonly string[],
): string[] {
  const known = new Set(techniques.map((t) => t.id));
  return scenario.suggestedTechniques.filter((id) => imposable.includes(id) && known.has(id));
}

/** One of them, for the share of drills asked. */
function pickImposedTechnique(
  scenario: ScenarioEntry,
  techniques: readonly TechniqueEntry[],
  imposable: readonly string[],
  random: () => number,
  share: number,
): string | null {
  const candidates = candidatesFor(scenario, techniques, imposable);
  if (candidates.length === 0 || random() >= share) return null;
  return candidates[Math.floor(random() * candidates.length)] ?? null;
}

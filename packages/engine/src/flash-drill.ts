import type { CorpusEntry } from "@talk/shared";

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
  random,
}: PickFlashDrillInput): FlashDrill | null {
  const repartie = corpus.filter(
    (entry) => entry.module === "repartie" && entry.status === "validated",
  );
  const scenarios = repartie.filter(
    (entry): entry is ScenarioEntry => entry.kind === "scenario" && entry.level <= level,
  );
  const fresh = scenarios.filter((entry) => !recentScenarioIds.includes(entry.id));
  const pool = fresh.length > 0 ? fresh : scenarios;
  const scenario = pool[Math.floor(random() * pool.length)];
  if (!scenario) return null;
  const techniques = repartie.filter(
    (entry): entry is TechniqueEntry =>
      entry.kind === "technique" && isTechniqueAvailable(entry, level, unlockedTechniqueIds),
  );
  const imposedTechniqueId = pickImposedTechnique(
    scenario,
    techniques,
    imposableTechniqueIds,
    random,
  );
  const required = techniques.find((t) => t.id === imposedTechniqueId)?.requires;
  const imposedFramework =
    corpus.find(
      (entry): entry is FrameworkEntry => entry.kind === "framework" && entry.id === required,
    ) ?? null;
  return {
    scenario,
    timeLimitSeconds: timeLimitSeconds(level),
    techniques,
    imposedTechniqueId,
    imposedFramework,
  };
}

/** Level 1: 20 s; from level 2 ("Pression") on: 15 s. The optional 10 s of level 4 is not used yet. */
function timeLimitSeconds(level: number): number {
  return level <= 1 ? 20 : 15;
}

/** Share of drills that impose a technique when one can be imposed; to calibrate after two weeks. */
export const IMPOSED_TECHNIQUE_SHARE = 0.5;

/** A technique the scenario suggests, that the learner has recognized, half the time. */
function pickImposedTechnique(
  scenario: ScenarioEntry,
  techniques: readonly TechniqueEntry[],
  imposable: readonly string[],
  random: () => number,
): string | null {
  const known = new Set(techniques.map((t) => t.id));
  const candidates = scenario.suggestedTechniques.filter(
    (id) => imposable.includes(id) && known.has(id),
  );
  if (candidates.length === 0 || random() >= IMPOSED_TECHNIQUE_SHARE) return null;
  return candidates[Math.floor(random() * candidates.length)] ?? null;
}

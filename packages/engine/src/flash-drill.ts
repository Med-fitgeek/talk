import type { CorpusEntry } from "@talk/shared";

type ScenarioEntry = Extract<CorpusEntry, { kind: "scenario" }>;
type TechniqueEntry = Extract<CorpusEntry, { kind: "technique" }>;

export interface FlashDrill {
  scenario: ScenarioEntry;
  /** Chrono of the answer (F-20, specs/docs/modules/01-repartie.md, "Roadmap par niveaux"). */
  timeLimitSeconds: number;
  /** Techniques the learner's level gives access to; the evaluator's model answers use these. */
  techniques: TechniqueEntry[];
}

export interface PickFlashDrillInput {
  corpus: readonly CorpusEntry[];
  /** The learner's current repartie level. */
  level: number;
  /** Scenarios used recently, to avoid repeating them while others remain. */
  recentScenarioIds: readonly string[];
  /** Returns a number in [0, 1), like Math.random. */
  random: () => number;
}

/** F-20: the next flash drill. Returns null when no scenario is available. */
export function pickFlashDrill({
  corpus,
  level,
  recentScenarioIds,
  random,
}: PickFlashDrillInput): FlashDrill | null {
  const available = corpus.filter(
    (entry) => entry.module === "repartie" && entry.status === "validated" && entry.level <= level,
  );
  const scenarios = available.filter((entry): entry is ScenarioEntry => entry.kind === "scenario");
  const fresh = scenarios.filter((entry) => !recentScenarioIds.includes(entry.id));
  const pool = fresh.length > 0 ? fresh : scenarios;
  const scenario = pool[Math.floor(random() * pool.length)];
  if (!scenario) return null;
  return {
    scenario,
    timeLimitSeconds: timeLimitSeconds(level),
    techniques: available.filter((entry): entry is TechniqueEntry => entry.kind === "technique"),
  };
}

/** Level 1: 20 s; from level 2 ("Pression") on: 15 s. The optional 10 s of level 4 is not used yet. */
function timeLimitSeconds(level: number): number {
  return level <= 1 ? 20 : 15;
}

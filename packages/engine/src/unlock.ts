// F-32, ADR 0011: a technique that requires a framework opens with it, whatever the repartie level.
import type { CorpusEntry } from "@talk/shared";

import { FRAMEWORK_STEPS } from "./framework-review.ts";
import type { ReviewState } from "./review.ts";
import { TECHNIQUE_CARD_TYPE } from "./technique-review.ts";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;

/**
 * Techniques opened by their framework: it is recognized (or acquired), or the technique was
 * already met, so that a lapse on the framework does not take back a card under review.
 */
export function unlockedTechniqueIds(
  corpus: readonly CorpusEntry[],
  states: readonly ReviewState[],
): Set<string> {
  const recognized = new Set(
    states
      .filter(
        (s) =>
          s.cardType === FRAMEWORK_STEPS && (s.status === "recognized" || s.status === "acquired"),
      )
      .map((s) => s.itemId),
  );
  const met = new Set(
    states.filter((s) => s.cardType === TECHNIQUE_CARD_TYPE).map((s) => s.itemId),
  );
  return new Set(
    corpus.flatMap((entry) =>
      entry.kind === "technique" &&
      entry.requires !== undefined &&
      (recognized.has(entry.requires) || met.has(entry.id))
        ? [entry.id]
        : [],
    ),
  );
}

export function isTechniqueAvailable(
  technique: Technique,
  level: number,
  unlocked: ReadonlySet<string>,
): boolean {
  return technique.requires === undefined ? technique.level <= level : unlocked.has(technique.id);
}

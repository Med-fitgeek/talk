// F-32, ADR 0011: a technique that requires a framework opens with it, whatever the repartie level.
import type { CorpusEntry, Profile } from "@talk/shared";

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
  states: readonly Pick<ReviewState, "itemId" | "cardType" | "status">[],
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

type Levels = Profile["levels"];
const PRESENTED_MODULES = ["vocabulaire", "figures"] as const;

/**
 * F-43 ("Déblocage" in specs/docs/modules/03-vocabulaire.md): a level of vocabulary or figures
 * opens once every validated item of the open levels was presented; a level without items is
 * passed over; an open level does not close again.
 */
export function unlockedLevels(
  corpus: readonly CorpusEntry[],
  states: readonly ReviewState[],
  levels: Levels,
): Levels {
  const presented = new Set(states.filter((s) => s.firstReviewedAt !== null).map((s) => s.itemId));
  const next = { ...levels };
  for (const module of PRESENTED_MODULES) {
    const items = corpus.filter(
      (entry) =>
        (entry.kind === "word" || entry.kind === "figure") &&
        entry.module === module &&
        entry.status === "validated",
    );
    const last = Math.max(0, ...items.map((item) => item.level));
    let level = levels[module];
    while (level < last && items.every((item) => item.level > level || presented.has(item.id))) {
      level += 1;
    }
    next[module] = level;
  }
  return next;
}

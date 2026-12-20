// T2.2, F-22: technique review cards ("Révision de technique" in specs/docs/modules/01-repartie.md):
// recognise the technique used in an example.
import type { CorpusEntry } from "@talk/shared";

import { type ReviewGrade, type ReviewState, dueReviews, parisDayOf } from "./review.ts";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;
type Example = Technique["examples"][number];

/** Card type of a technique review in ReviewState. */
export const TECHNIQUE_CARD_TYPE = "example-to-technique";

export interface TechniqueCard {
  techniqueId: string;
  example: Example;
  /** Ids of the techniques offered, the right one among them, in a random order. */
  choices: string[];
}

export function techniqueCard({
  technique,
  catalogue,
  random,
}: {
  technique: Technique;
  catalogue: readonly Technique[];
  random: () => number;
}): TechniqueCard {
  const example = technique.examples[Math.floor(random() * technique.examples.length)];
  if (!example) throw new Error(`${technique.id} has no example`);
  const ids = [...new Set([technique.id, ...catalogue.map((t) => t.id)])];
  // Fisher-Yates with the random numbers given.
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = ids[i];
    const b = ids[j];
    if (a === undefined || b === undefined) continue;
    ids[i] = b;
    ids[j] = a;
  }
  return { techniqueId: technique.id, example, choices: ids };
}

/** Recognising the technique is a success; the review grade the engine records (ADR 0010). */
export function gradeTechniqueChoice(card: TechniqueCard, chosenId: string): ReviewGrade {
  return chosenId === card.techniqueId ? "good" : "again";
}

export interface TechniqueReviewPlan {
  /** Technique cards due today, most overdue first. */
  due: ReviewState[];
  /** The technique to introduce today, if any. */
  newTechniqueId: string | null;
}

/**
 * Today's technique reviews: the due cards, and at most one new technique a day (pedagogy.md:
 * one new notion per session; T4.1 will compose sessions), taken in catalogue order.
 */
export function planTechniqueReviews({
  catalogue,
  states,
  now,
  limit,
}: {
  catalogue: readonly Technique[];
  states: readonly ReviewState[];
  now: Date;
  limit?: number;
}): TechniqueReviewPlan {
  const cards = states.filter((s) => s.cardType === TECHNIQUE_CARD_TYPE);
  const today = parisDayOf(now);
  const startedToday = cards.some(
    (s) => s.firstReviewedAt !== null && parisDayOf(s.firstReviewedAt) === today,
  );
  const started = new Set(cards.filter((s) => s.fsrs.reps > 0).map((s) => s.itemId));
  const next = catalogue.find((t) => !started.has(t.id));
  return {
    due: dueReviews(cards, now, limit === undefined ? {} : { limit }),
    newTechniqueId: startedToday || !next ? null : next.id,
  };
}

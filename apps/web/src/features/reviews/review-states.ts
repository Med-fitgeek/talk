import { type ReviewState, TECHNIQUE_CARD_TYPE } from "@talk/engine";
import type { CorpusEntry, ReviewStateData, ReviewStateRecord } from "@talk/shared";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;

/** A stored record as the engine works on it. The FSRS card is kept as the scheduler wrote it. */
export function toEngineState(record: ReviewStateRecord): ReviewState {
  return {
    itemId: record.itemId,
    cardType: record.cardType,
    fsrs: record.fsrs as ReviewState["fsrs"],
    status: record.status,
    firstReviewedAt: record.firstReviewedAt,
    validProductions: record.validProductions,
  };
}

export function toStoredState(state: ReviewState): ReviewStateData {
  return { ...state, fsrs: state.fsrs };
}

/** Replaces the state of the same card, or adds it. */
export function upsertState(states: readonly ReviewState[], state: ReviewState): ReviewState[] {
  const rest = states.filter((s) => !(s.itemId === state.itemId && s.cardType === state.cardType));
  return [...rest, state];
}

/** Validated repartie techniques up to the learner's level, by level then order (F-22). */
export function techniqueCatalogue(corpus: readonly CorpusEntry[], level: number): Technique[] {
  return corpus
    .filter(
      (entry): entry is Technique =>
        entry.kind === "technique" &&
        entry.module === "repartie" &&
        entry.status === "validated" &&
        entry.level <= level,
    )
    .sort((a, b) => a.level - b.level || a.order - b.order);
}

/** F-22: a technique becomes imposable in drills once recognized (ADR 0010). */
export function imposableTechniques(states: readonly ReviewState[]): string[] {
  return states
    .filter(
      (s) =>
        s.cardType === TECHNIQUE_CARD_TYPE &&
        (s.status === "recognized" || s.status === "acquired"),
    )
    .map((s) => s.itemId);
}

import {
  isTechniqueAvailable,
  type ReviewItem,
  type ReviewState,
  TECHNIQUE_CARD_TYPE,
} from "@talk/engine";
import type { CorpusEntry, Profile, ReviewStateData, ReviewStateRecord } from "@talk/shared";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;
type Framework = Extract<CorpusEntry, { kind: "framework" }>;

/** A stored record as the engine works on it. The FSRS card is kept as the scheduler wrote it. */
export function toEngineState(record: ReviewStateRecord): ReviewState {
  return {
    itemId: record.itemId,
    cardType: record.cardType,
    fsrs: record.fsrs as ReviewState["fsrs"],
    status: record.status,
    firstReviewedAt: record.firstReviewedAt,
    validProductions: record.validProductions,
    // Records written before free production have no such field.
    lastFailedAt: record.lastFailedAt ?? null,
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

/**
 * Validated repartie techniques up to the learner's level, plus those their framework opened
 * (F-32), by level then order (F-22).
 */
export function techniqueCatalogue(
  corpus: readonly CorpusEntry[],
  level: number,
  unlocked: ReadonlySet<string>,
): Technique[] {
  return corpus
    .filter(
      (entry): entry is Technique =>
        entry.kind === "technique" &&
        entry.module === "repartie" &&
        entry.status === "validated" &&
        isTechniqueAvailable(entry, level, unlocked),
    )
    .sort((a, b) => a.level - b.level || a.order - b.order);
}

/** Validated frameworks up to the learner's structuration level, by level then order (F-30). */
export function frameworkCatalogue(corpus: readonly CorpusEntry[], level: number): Framework[] {
  return corpus
    .filter(
      (entry): entry is Framework =>
        entry.kind === "framework" && entry.status === "validated" && entry.level <= level,
    )
    .sort((a, b) => a.level - b.level || a.order - b.order);
}

type Vocabulary = Extract<ReviewItem, { kind: "word" | "figure" }>;

/**
 * What the reviews draw from: validated frameworks, techniques, words and figures up to the
 * learner's level in each module. Words and figures go by level, then order when they have one, then id.
 */
export function reviewCatalogue(
  corpus: readonly CorpusEntry[],
  levels: Profile["levels"],
  unlocked: ReadonlySet<string>,
): ReviewItem[] {
  const vocabulary = corpus
    .filter(
      (entry): entry is Vocabulary =>
        (entry.kind === "word" || entry.kind === "figure") &&
        entry.status === "validated" &&
        entry.level <= levels[entry.module],
    )
    .sort(
      (a, b) =>
        a.level - b.level ||
        (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
        a.id.localeCompare(b.id),
    );
  return [
    ...frameworkCatalogue(corpus, levels.structuration),
    ...techniqueCatalogue(corpus, levels.repartie, unlocked),
    ...vocabulary,
  ];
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

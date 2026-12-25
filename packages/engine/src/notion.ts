// F-44, ADR 0019: the path of a notion that has a lesson, in five steps (specs/docs/pedagogy.md,
// "Apprendre avant de répondre").
import type { CorpusEntry, Lesson, NotionPathData } from "@talk/shared";

import { REVIEW_CARD_TYPES, type ReviewItem } from "./review-session.ts";
import type { ReviewState, Reviews } from "./review.ts";
import { TECHNIQUE_CARD_TYPE } from "./technique-review.ts";

export const NOTION_STEPS = ["lesson", "recognize", "apply", "create", "reply"] as const;
export type NotionStep = (typeof NOTION_STEPS)[number];

/** The notion counts as discovered once this many steps are done. */
export const DISCOVERY_STEPS = 2;

/** The step to do after `done` steps; null when the path is finished. */
export function notionStep(done: number): NotionStep | null {
  return NOTION_STEPS[done] ?? null;
}

/** The first two steps are done on the device; Claude grades the others. */
export function isNotionStepOpen(done: number, online: boolean): boolean {
  return notionStep(done) !== null && (online || done < DISCOVERY_STEPS);
}

/**
 * The validated lesson of a figure or technique; null when it has none, and the notion is
 * discovered as before. The lesson of a framework comes with milestone 12, wave 3.
 */
export function lessonOf(corpus: readonly CorpusEntry[], itemId: string): Lesson | null {
  if (!itemId.startsWith("figure.") && !itemId.startsWith("technique.")) return null;
  return (
    corpus.find(
      (entry): entry is Extract<CorpusEntry, { kind: "lesson" }> =>
        entry.kind === "lesson" && entry.status === "validated" && entry.target === itemId,
    ) ?? null
  );
}

/**
 * The states of a notion's cards once it is discovered: presented today, never reviewed, and so
 * due from tomorrow (dueReviews). Cards that already have a state are left out.
 */
export function discoverNotion({
  reviews,
  item,
  states,
  now,
}: {
  reviews: Reviews;
  item: ReviewItem;
  states: readonly ReviewState[];
  now: Date;
}): ReviewState[] {
  return REVIEW_CARD_TYPES[item.kind]
    .filter((type) => !states.some((s) => s.itemId === item.id && s.cardType === type))
    .map((cardType) => ({
      ...reviews.newReviewState({ itemId: item.id, cardType, now }),
      status: "learning",
      firstReviewedAt: now,
    }));
}

/**
 * The techniques a drill may impose: recognized in review (F-22, ADR 0010) and their lesson done,
 * the lesson and the recognition of their path (ADR 0019).
 */
export function imposableTechniqueIds(
  states: readonly Pick<ReviewState, "itemId" | "cardType" | "status">[],
  paths: readonly NotionPathData[],
): string[] {
  const taught = new Set(
    paths.filter(({ done }) => done >= DISCOVERY_STEPS).map(({ itemId }) => itemId),
  );
  return states
    .filter(
      (s) =>
        s.cardType === TECHNIQUE_CARD_TYPE &&
        (s.status === "recognized" || s.status === "acquired") &&
        taught.has(s.itemId),
    )
    .map((s) => s.itemId);
}

/** A discovered notion whose path still has steps: it is finished before a new one. */
export function unfinishedNotion({
  corpus,
  items,
  states,
  paths,
}: {
  corpus: readonly CorpusEntry[];
  items: readonly ReviewItem[];
  states: readonly Pick<ReviewState, "itemId" | "firstReviewedAt">[];
  paths: readonly NotionPathData[];
}): string | null {
  const unfinished = paths.find(
    ({ itemId, done }) =>
      notionStep(done) !== null &&
      items.some((item) => item.id === itemId) &&
      lessonOf(corpus, itemId) !== null &&
      states.some((s) => s.itemId === itemId && s.firstReviewedAt !== null),
  );
  return unfinished?.itemId ?? null;
}

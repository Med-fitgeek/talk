// Today's review cards for techniques, words and figures (specs/docs/pedagogy.md, "Composition
// d'une session quotidienne").
import type { CorpusEntry } from "@talk/shared";

import { EXAMPLE_TO_FIGURE, FIGURE_TO_DEFINITION } from "./figure-review.ts";
import { type ReviewState, dueReviews, parisDayOf } from "./review.ts";
import { TECHNIQUE_CARD_TYPE } from "./technique-review.ts";
import { DEFINITION_TO_WORD, WORD_TO_DEFINITION } from "./word-review.ts";

export type ReviewItem = Extract<CorpusEntry, { kind: "technique" | "word" | "figure" }>;

/** The cards of each kind of item, in the order a new item presents them. */
export const REVIEW_CARD_TYPES: Record<ReviewItem["kind"], readonly string[]> = {
  technique: [TECHNIQUE_CARD_TYPE],
  word: [DEFINITION_TO_WORD, WORD_TO_DEFINITION],
  figure: [EXAMPLE_TO_FIGURE, FIGURE_TO_DEFINITION],
};

/** Breaks ties between kinds when a new notion is chosen. */
const KINDS = ["technique", "word", "figure"] as const;

export interface PlannedCard {
  itemId: string;
  cardType: string;
  /** null when the card of an introduced item was never answered. */
  state: ReviewState | null;
}

export interface ReviewPlan {
  cards: PlannedCard[];
  /** The item to introduce today, if any. */
  newItemId: string | null;
}

/**
 * The due cards (most overdue first), then the cards of introduced items never answered; at most
 * one new item a day, all kinds together (pedagogy.md: one new notion per session; T4.1 will
 * compose sessions). The new item comes from the kind that has waited longest.
 */
export function planReviews({
  items,
  states,
  now,
  limit = Number.POSITIVE_INFINITY,
}: {
  /** What the learner's levels give access to; each kind in its order of introduction. */
  items: readonly ReviewItem[];
  states: readonly ReviewState[];
  now: Date;
  limit?: number;
}): ReviewPlan {
  const byId = new Map(items.map((item) => [item.id, item]));
  const offered = states.filter((state) => {
    const item = byId.get(state.itemId);
    return item && REVIEW_CARD_TYPES[item.kind].includes(state.cardType);
  });

  /** When each item was first shown. */
  const introducedAt = new Map<string, Date>();
  for (const { itemId, firstReviewedAt } of offered) {
    if (firstReviewedAt === null) continue;
    const known = introducedAt.get(itemId);
    if (!known || firstReviewedAt < known) introducedAt.set(itemId, firstReviewedAt);
  }

  const due: PlannedCard[] = dueReviews(offered, now).map((state) => ({
    itemId: state.itemId,
    cardType: state.cardType,
    state,
  }));
  const missing: PlannedCard[] = items
    .filter((item) => introducedAt.has(item.id))
    .flatMap((item) =>
      REVIEW_CARD_TYPES[item.kind]
        .filter((type) => !offered.some((s) => s.itemId === item.id && s.cardType === type))
        .map((cardType) => ({ itemId: item.id, cardType, state: null })),
    );

  const today = parisDayOf(now);
  const startedToday = [...introducedAt.values()].some((at) => parisDayOf(at) === today);
  return {
    cards: siblingsApart([...due, ...missing].slice(0, limit), byId),
    newItemId: startedToday ? null : nextItem(items, introducedAt),
  };
}

/**
 * One card per item first, then the second cards: a card shows the answer of its sibling. When
 * both are due, the one asking for the name comes first.
 */
function siblingsApart(
  cards: readonly PlannedCard[],
  byId: ReadonlyMap<string, ReviewItem>,
): PlannedCard[] {
  const groups = new Map<string, PlannedCard[]>();
  for (const card of cards) groups.set(card.itemId, [...(groups.get(card.itemId) ?? []), card]);
  const rank = (card: PlannedCard) =>
    REVIEW_CARD_TYPES[byId.get(card.itemId)?.kind ?? "technique"].indexOf(card.cardType);
  const sorted = [...groups.values()].map((group) => group.sort((a, b) => rank(a) - rank(b)));
  return [...sorted.flatMap((g) => g.slice(0, 1)), ...sorted.flatMap((g) => g.slice(1))];
}

/** The next item of the kind whose last introduction is the oldest, never-introduced first. */
function nextItem(
  items: readonly ReviewItem[],
  introducedAt: ReadonlyMap<string, Date>,
): string | null {
  const candidates = KINDS.flatMap((kind) => {
    const ofKind = items.filter((item) => item.kind === kind);
    const next = ofKind.find((item) => !introducedAt.has(item.id));
    const last = Math.max(0, ...ofKind.map((item) => introducedAt.get(item.id)?.getTime() ?? 0));
    return next ? [{ id: next.id, last }] : [];
  });
  return candidates.sort((a, b) => a.last - b.last)[0]?.id ?? null;
}

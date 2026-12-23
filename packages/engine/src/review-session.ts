// Today's review cards for frameworks, techniques, words and figures (specs/docs/pedagogy.md, "Composition
// d'une session quotidienne").
import type { CorpusEntry, ModuleId } from "@talk/shared";

import { EXAMPLE_TO_FIGURE, FIGURE_TO_DEFINITION } from "./figure-review.ts";
import { FRAMEWORK_STEPS } from "./framework-review.ts";
import { type ReviewState, dueReviews, parisDayOf } from "./review.ts";
import { TECHNIQUE_CARD_TYPE } from "./technique-review.ts";
import { DEFINITION_TO_WORD, PRECISE_WORD, WORD_TO_DEFINITION } from "./word-review.ts";

export type ReviewItem = Extract<
  CorpusEntry,
  { kind: "framework" | "technique" | "word" | "figure" }
>;

/** The cards a new item presents on its first day, by kind, in order. */
export const REVIEW_CARD_TYPES: Record<ReviewItem["kind"], readonly string[]> = {
  framework: [FRAMEWORK_STEPS],
  technique: [TECHNIQUE_CARD_TYPE],
  word: [DEFINITION_TO_WORD, WORD_TO_DEFINITION],
  figure: [EXAMPLE_TO_FIGURE, FIGURE_TO_DEFINITION],
};

/**
 * Every card of an item, in the order of a session: a word with a vague sentence has a third card,
 * which asks for the word and so comes before the one that shows it.
 */
function cardTypesOf(item: ReviewItem): readonly string[] {
  return item.kind === "word" && item.vagueSentence !== undefined
    ? [DEFINITION_TO_WORD, PRECISE_WORD, WORD_TO_DEFINITION]
    : REVIEW_CARD_TYPES[item.kind];
}

/** Breaks ties between kinds when a new notion is chosen (pedagogy.md). */
const KINDS = ["framework", "technique", "word", "figure"] as const;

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
    return item && cardTypesOf(item).includes(state.cardType);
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
  const today = parisDayOf(now);
  const missing: PlannedCard[] = items.flatMap((item) => {
    const introduced = introducedAt.get(item.id);
    if (!introduced) return [];
    return (
      cardTypesOf(item)
        // The vague sentence waits for the day after the word was introduced.
        .filter((type) => type !== PRECISE_WORD || parisDayOf(introduced) !== today)
        .filter((type) => !offered.some((s) => s.itemId === item.id && s.cardType === type))
        .map((cardType) => ({ itemId: item.id, cardType, state: null }))
    );
  });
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
  const rank = (card: PlannedCard) => {
    const item = byId.get(card.itemId);
    return item ? cardTypesOf(item).indexOf(card.cardType) : 0;
  };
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

/**
 * The reviews of one module (F-51). The day's new notion is still chosen among all kinds together:
 * it shows in the module whose turn it is.
 */
export function planModuleReviews({
  module,
  limit,
  ...input
}: Parameters<typeof planReviews>[0] & { module: ModuleId; limit: number }): ReviewPlan {
  const inModule = new Set(
    input.items.filter((item) => item.module === module).map((item) => item.id),
  );
  const { cards, newItemId } = planReviews(input);
  return {
    cards: cards.filter((card) => inModule.has(card.itemId)).slice(0, limit),
    newItemId: newItemId !== null && inModule.has(newItemId) ? newItemId : null,
  };
}

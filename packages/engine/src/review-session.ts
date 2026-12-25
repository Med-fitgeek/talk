// Today's review cards for frameworks, techniques, words and figures (specs/docs/pedagogy.md, "Composition
// d'une session quotidienne").
import type { CorpusEntry, SessionPlan } from "@talk/shared";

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

/** The cards of the items on offer, and when each item was first shown. */
function introductions(items: readonly ReviewItem[], states: readonly ReviewState[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const offered = states.filter((state) => {
    const item = byId.get(state.itemId);
    return item && cardTypesOf(item).includes(state.cardType);
  });
  const introducedAt = new Map<string, Date>();
  for (const { itemId, firstReviewedAt } of offered) {
    if (firstReviewedAt === null) continue;
    const known = introducedAt.get(itemId);
    if (!known || firstReviewedAt < known) introducedAt.set(itemId, firstReviewedAt);
  }
  return { offered, introducedAt };
}

const introducedOn = (day: string, introducedAt: ReadonlyMap<string, Date>) =>
  [...introducedAt.values()].some((at) => parisDayOf(at) === day);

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
  const { offered, introducedAt } = introductions(items, states);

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
  const startedToday = introducedOn(today, introducedAt);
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
 * The due cards of some items only: those of a step (T6.3c). The new notion is left out; a step
 * offers it apart (discovery).
 */
export function planItemReviews({
  itemIds,
  limit,
  ...input
}: Parameters<typeof planReviews>[0] & {
  itemIds: ReadonlySet<string>;
  limit: number;
}): ReviewPlan {
  const { cards } = planReviews(input);
  return {
    cards: cards.filter((card) => itemIds.has(card.itemId)).slice(0, limit),
    newItemId: null,
  };
}

/** New notions a day, the session's included (ADR 0018); a setting, to revisit with use. */
export const DAILY_DISCOVERIES = 3;

/** How many items on offer were first shown today (Paris). */
function discoveredToday(introducedAt: ReadonlyMap<string, Date>, now: Date): number {
  const today = parisDayOf(now);
  return [...introducedAt.values()].filter((at) => parisDayOf(at) === today).length;
}

export type Discovery = { kind: "today"; itemId: string } | { kind: "tomorrow" };

/**
 * The next new notion among `itemIds`, in their order of introduction, while the day allows one
 * more; null when all were presented.
 */
export function discovery({
  itemIds,
  items,
  states,
  now,
}: {
  itemIds: ReadonlySet<string>;
  items: readonly ReviewItem[];
  states: readonly ReviewState[];
  now: Date;
}): Discovery | null {
  const { introducedAt } = introductions(items, states);
  const next = items.find((item) => itemIds.has(item.id) && !introducedAt.has(item.id));
  if (!next) return null;
  return discoveredToday(introducedAt, now) < DAILY_DISCOVERIES
    ? { kind: "today", itemId: next.id }
    : { kind: "tomorrow" };
}

/**
 * The session offers no notion once one was discovered today, even if its plan was made before
 * (pedagogy.md). A notion it has started on stays. The same plan when nothing changes.
 */
export function withoutSpentNotion(
  plan: SessionPlan,
  {
    items,
    states,
    now,
  }: { items: readonly ReviewItem[]; states: readonly ReviewState[]; now: Date },
): SessionPlan {
  const { introducedAt } = introductions(items, states);
  const taken = discoveredToday(introducedAt, now) > 0;
  const spent = (step: SessionPlan["steps"][number]) => {
    if (!taken) return step;
    if (step.kind === "warmup") {
      const { newItem, done } = step;
      return newItem === null || done.some((card) => card.itemId === newItem.itemId)
        ? step
        : { ...step, newItem: null };
    }
    const untouched = step.kind === "notion" && step.done === 0 && !introducedAt.has(step.itemId);
    return untouched && step.count > 0 ? { ...step, count: 0 } : step;
  };
  // A step stays in its place, even left empty: an empty one is done.
  const steps = plan.steps.map(spent);
  return steps.every((step, i) => step === plan.steps[i]) ? plan : { ...plan, steps };
}

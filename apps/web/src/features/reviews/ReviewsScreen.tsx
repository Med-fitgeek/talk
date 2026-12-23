import {
  cardsLeftToday,
  type PlannedCard,
  REVIEW_CARD_TYPES,
  type ReviewGrade,
  type ReviewItem,
  type ReviewPlan,
  type ReviewState,
  type Reviews,
  planReviews,
  reviewLogEntry,
} from "@talk/engine";
import type { ReviewLogData } from "@talk/shared";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";
import { NewNotion } from "./NewNotion.tsx";
import { ReviewCard } from "./cards.tsx";

const t = messages.reviews;

type Step =
  | { kind: "intro" }
  | { kind: "new"; item: ReviewItem }
  | { kind: "card"; item: ReviewItem; card: PlannedCard }
  | { kind: "done" };

export interface ReviewsScreenProps {
  /** Items the learner's levels give access to, each kind in its order of introduction. */
  items: readonly ReviewItem[];
  states: readonly ReviewState[];
  reviews: Reviews;
  /** Stores a card's new state, and the answer in the review log. */
  onSave: (state: ReviewState, answer: ReviewLogData) => Promise<void>;
  /** Card answers already given: those of today count towards the daily limit. */
  log?: readonly ReviewLogData[];
  /** The cards to play, when the daily session planned them. */
  planned?: ReviewPlan;
  /** Offers to go on once the cards are done (the daily session). */
  onFinished?: () => void;
  title?: string;
  /** Said once the cards are done. */
  doneText?: string;
  /** Opens straight on the new item's sheet, when there is no card to announce. */
  discovering?: boolean;
  now?: () => Date;
  random?: () => number;
}

/** T2.2 and T2.4a, F-22 and F-40: today's review cards, and at most one new item. */
export function ReviewsScreen({
  items,
  states,
  reviews,
  onSave,
  log = [],
  planned,
  onFinished,
  title = t.title,
  doneText = t.done,
  discovering = false,
  now = () => new Date(),
  random = Math.random,
}: ReviewsScreenProps) {
  // The plan is fixed when the screen opens: cards reviewed now are not offered again today.
  const [plan] = useState(
    () => planned ?? planReviews({ items, states, now: now(), limit: cardsLeftToday(log, now()) }),
  );
  const byId = new Map(items.map((item) => [item.id, item]));
  const first = discovering && plan.newItemId ? byId.get(plan.newItemId) : undefined;
  const [queue, setQueue] = useState<PlannedCard[]>(plan.cards);
  const [pendingNew, setPendingNew] = useState(first ? null : plan.newItemId);
  const [step, setStep] = useState<Step>(first ? { kind: "new", item: first } : { kind: "intro" });
  const total = plan.cards.length + (plan.newItemId ? 1 : 0);

  function advance(rest: PlannedCard[] = queue) {
    const [card, ...others] = rest;
    const item = card && byId.get(card.itemId);
    if (card && item) {
      setQueue(others);
      setStep({ kind: "card", item, card });
      return;
    }
    const fresh = pendingNew ? byId.get(pendingNew) : undefined;
    if (fresh) {
      setPendingNew(null);
      setStep({ kind: "new", item: fresh });
      return;
    }
    setStep({ kind: "done" });
  }

  function grade(card: PlannedCard, result: ReviewGrade) {
    // The card as stored now: a production may have been recorded since the plan was made.
    const current = states.find((s) => s.itemId === card.itemId && s.cardType === card.cardType);
    const state =
      current ??
      card.state ??
      reviews.newReviewState({ itemId: card.itemId, cardType: card.cardType, now: now() });
    const at = now();
    void onSave(reviews.recordReview(state, result, at), reviewLogEntry(state, result, at));
  }

  return (
    <section className="card" aria-labelledby="reviews-title">
      <h1 id="reviews-title">{title}</h1>

      {step.kind === "intro" &&
        (total === 0 ? (
          <p>{t.nothing}</p>
        ) : (
          <>
            <p>{t.dueCount(plan.cards.length)}</p>
            <div className="foot">
              <button
                type="button"
                className="button"
                onClick={() => {
                  advance();
                }}
              >
                {t.start}
              </button>
            </div>
          </>
        ))}

      {step.kind === "new" && (
        <NewNotion
          item={step.item}
          onContinue={() => {
            const { id, kind } = step.item;
            advance(
              REVIEW_CARD_TYPES[kind].map((cardType) => ({ itemId: id, cardType, state: null })),
            );
          }}
        />
      )}

      {step.kind === "card" && (
        <ReviewCard
          key={`${step.card.itemId}:${step.card.cardType}`}
          item={step.item}
          cardType={step.card.cardType}
          items={items}
          random={random}
          onGrade={(result) => {
            grade(step.card, result);
          }}
          onNext={() => {
            advance();
          }}
        />
      )}

      {step.kind === "done" && (
        <>
          <p role="status">{doneText}</p>
          {onFinished && (
            <div className="foot">
              <button type="button" className="button" onClick={onFinished}>
                {messages.session.continue}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

import {
  type ReviewState,
  type Reviews,
  TECHNIQUE_CARD_TYPE,
  type TechniqueCard,
  gradeTechniqueChoice,
  planTechniqueReviews,
  techniqueCard,
} from "@talk/engine";
import type { CorpusEntry } from "@talk/shared";
import { useState } from "react";

import { messages } from "../../i18n/index.ts";

const t = messages.reviews;
type Technique = Extract<CorpusEntry, { kind: "technique" }>;

/** How many due cards a day at most (pedagogy.md: reviews must not take the whole session). */
const DAILY_LIMIT = 10;

type Step =
  | { kind: "intro" }
  | { kind: "new"; technique: Technique }
  | { kind: "card"; card: TechniqueCard; state: ReviewState; chosen: string | null }
  | { kind: "done" };

export interface ReviewsScreenProps {
  /** Techniques the learner's level gives access to, in catalogue order. */
  catalogue: readonly Technique[];
  states: readonly ReviewState[];
  reviews: Reviews;
  /** Stores a card's new state. */
  onSave: (state: ReviewState) => Promise<void>;
  now?: () => Date;
  random?: () => number;
}

/** T2.2, F-22: today's technique review cards, and at most one new technique. */
export function ReviewsScreen({
  catalogue,
  states,
  reviews,
  onSave,
  now = () => new Date(),
  random = Math.random,
}: ReviewsScreenProps) {
  // The plan is fixed when the screen opens: cards reviewed now are not offered again today.
  const [plan] = useState(() =>
    planTechniqueReviews({ catalogue, states, now: now(), limit: DAILY_LIMIT }),
  );
  const [queue, setQueue] = useState<ReviewState[]>(plan.due);
  const [pendingNew, setPendingNew] = useState(plan.newTechniqueId);
  const [step, setStep] = useState<Step>({ kind: "intro" });
  const byId = new Map(catalogue.map((technique) => [technique.id, technique]));
  const total = plan.due.length + (plan.newTechniqueId ? 1 : 0);

  function cardStep(state: ReviewState): Step {
    const technique = byId.get(state.itemId);
    if (!technique) return { kind: "done" };
    return {
      kind: "card",
      card: techniqueCard({ technique, catalogue, random }),
      state,
      chosen: null,
    };
  }

  function advance(rest: ReviewState[] = queue) {
    const [next, ...others] = rest;
    if (next) {
      setQueue(others);
      setStep(cardStep(next));
      return;
    }
    const technique = pendingNew ? byId.get(pendingNew) : undefined;
    if (technique) {
      setPendingNew(null);
      setStep({ kind: "new", technique });
      return;
    }
    setStep({ kind: "done" });
  }

  function choose(chosen: string) {
    if (step.kind !== "card" || step.chosen !== null) return;
    const next = reviews.recordReview(step.state, gradeTechniqueChoice(step.card, chosen), now());
    setStep({ ...step, chosen });
    void onSave(next);
  }

  return (
    <section className="card" aria-labelledby="reviews-title">
      <h2 id="reviews-title">{t.title}</h2>

      {step.kind === "intro" &&
        (total === 0 ? (
          <p>{t.nothing}</p>
        ) : (
          <>
            <p>{t.dueCount(plan.due.length)}</p>
            <button
              type="button"
              className="button"
              onClick={() => {
                advance();
              }}
            >
              {t.start}
            </button>
          </>
        ))}

      {step.kind === "new" && (
        <>
          <p className="tag">{t.newTitle}</p>
          <h3>{step.technique.name}</h3>
          <p>
            <span className="label">{t.principle} : </span>
            {step.technique.principle}
          </p>
          <h4>{t.whenToUse}</h4>
          <ul>
            {step.technique.whenToUse.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h4>{t.whenToAvoid}</h4>
          <ul>
            {step.technique.whenToAvoid.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {step.technique.examples[0] && (
            <>
              <h4>{t.example}</h4>
              <blockquote className="their-line">{step.technique.examples[0].theirLine}</blockquote>
              <p>{step.technique.examples[0].answer}</p>
            </>
          )}
          <button
            type="button"
            className="button"
            onClick={() => {
              const technique = step.technique;
              const fresh = reviews.newReviewState({
                itemId: technique.id,
                cardType: TECHNIQUE_CARD_TYPE,
                now: now(),
              });
              setStep(cardStep(fresh));
            }}
          >
            {t.understood}
          </button>
        </>
      )}

      {step.kind === "card" && (
        <>
          <p>
            <span className="label">{t.theySay} : </span>
          </p>
          <blockquote className="their-line">{step.card.example.theirLine}</blockquote>
          <p>
            <span className="label">{t.answered} : </span>
            {step.card.example.answer}
          </p>
          <fieldset className="technique-choices">
            <legend>{t.question}</legend>
            {step.card.choices.map((id) => (
              <button
                key={id}
                type="button"
                className={
                  step.chosen === null
                    ? "button button-secondary"
                    : id === step.card.techniqueId
                      ? "button button-right"
                      : id === step.chosen
                        ? "button button-wrong"
                        : "button button-secondary"
                }
                aria-pressed={step.chosen === id}
                disabled={step.chosen !== null}
                onClick={() => {
                  choose(id);
                }}
              >
                {byId.get(id)?.name ?? id}
              </button>
            ))}
          </fieldset>
          {step.chosen !== null && (
            <>
              <p role="status">
                {step.chosen === step.card.techniqueId
                  ? t.right
                  : t.wrong(byId.get(step.card.techniqueId)?.name ?? step.card.techniqueId)}{" "}
                {byId.get(step.card.techniqueId)?.principle}
              </p>
              <button
                type="button"
                className="button"
                onClick={() => {
                  advance();
                }}
              >
                {t.next}
              </button>
            </>
          )}
        </>
      )}

      {step.kind === "done" && <p role="status">{t.done}</p>}
    </section>
  );
}

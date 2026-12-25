// T4.1b, F-50: what is done of a daily session's plan, and what comes next ("Règles précises" in
// specs/docs/pedagogy.md).
import type { CardRef, ExerciseType, ReviewLogData, SessionPlan, SessionStep } from "@talk/shared";

import { isNotionStepOpen } from "./notion.ts";
import type { ReviewPlan } from "./review-session.ts";
import { parisDayOf } from "./review.ts";

/** pedagogy.md: cards a day at most. */
const DAILY_CARDS = 10;

/**
 * How many cards may still be reviewed today. Those of a notion discovered today come on top
 * (pedagogy.md): an item first presented by a card answered today. A notion whose path presented
 * it earlier (ADR 0019) has no such answer. `log` is the whole history.
 */
export function cardsLeftToday(
  log: readonly Pick<ReviewLogData, "itemId" | "cardType" | "reviewedAt" | "firstPresentation">[],
  now: Date,
): number {
  const today = parisDayOf(now);
  const isToday = (line: (typeof log)[number]) => parisDayOf(line.reviewedAt) === today;
  const known = new Set(log.filter((line) => !isToday(line)).map((line) => line.itemId));
  const fresh = new Set(
    log
      .filter((line) => isToday(line) && line.firstPresentation && !known.has(line.itemId))
      .map((line) => line.itemId),
  );
  const reviewed = new Set(
    log.filter((line) => isToday(line) && !fresh.has(line.itemId)).map(keyOf),
  );
  return Math.max(0, DAILY_CARDS - reviewed.size);
}

function keyOf({ itemId, cardType }: CardRef): string {
  return `${itemId} ${cardType}`;
}

type Warmup = Extract<SessionStep, { kind: "warmup" }>;

/** Every card the warm-up plans, those of the new notion included. */
function plannedCards({ cards, newItem }: Warmup): CardRef[] {
  const fresh = newItem?.cardTypes.map((cardType) => ({ itemId: newItem.itemId, cardType })) ?? [];
  return [...cards, ...fresh];
}

export function isStepDone(step: SessionStep): boolean {
  if (step.kind !== "warmup") return step.done >= step.count;
  const done = new Set(step.done.map(keyOf));
  return plannedCards(step).every((card) => done.has(keyOf(card)));
}

/** The warm-up as the review screen plays it, after an interruption too. */
export function warmupLeft(step: Warmup): ReviewPlan {
  const done = new Set(step.done.map(keyOf));
  const fresh = step.newItem;
  // The sheet of the new notion is read again until one of its cards is answered.
  const unread = fresh !== null && !step.done.some((card) => card.itemId === fresh.itemId);
  const cards = (unread ? step.cards : plannedCards(step))
    .filter((card) => !done.has(keyOf(card)))
    .map((card) => ({ ...card, state: null }));
  return { cards, newItemId: unread ? fresh.itemId : null };
}

/**
 * The index of the step to do now; null when none can be. Offline, only the reviews and the first
 * two steps of a notion are done.
 * `skipped` holds the steps that turned out to have nothing to offer.
 */
export function nextStep(
  plan: SessionPlan,
  { online, skipped = new Set() }: { online: boolean; skipped?: ReadonlySet<number> },
): number | null {
  const index = plan.steps.findIndex(
    (step, i) => !skipped.has(i) && !isStepDone(step) && (online || isDoneOffline(step)),
  );
  return index === -1 ? null : index;
}

function isDoneOffline(step: SessionStep): boolean {
  if (step.kind === "warmup") return true;
  return step.kind === "notion" && isNotionStepOpen(step.done, false);
}

/** The path of the session's notion reached `done` steps. */
export function recordSessionNotion(plan: SessionPlan, itemId: string, done: number): SessionPlan {
  return {
    ...plan,
    steps: plan.steps.map((step) =>
      step.kind === "notion" && step.itemId === itemId ? { ...step, done } : step,
    ),
  };
}

/** A planned card was answered. */
export function recordSessionCard(plan: SessionPlan, card: CardRef): SessionPlan {
  const { itemId, cardType } = card;
  return {
    ...plan,
    steps: plan.steps.map((step) => {
      if (step.kind !== "warmup") return step;
      const known = (cards: readonly CardRef[]) => cards.some((c) => keyOf(c) === keyOf(card));
      if (!known(plannedCards(step)) || known(step.done)) return step;
      return { ...step, done: [...step.done, { itemId, cardType }] };
    }),
  };
}

/** An exercise of the session was answered. */
export function recordSessionAttempt(
  plan: SessionPlan,
  exerciseType: ExerciseType,
  /** Set on a turn of a joute. */
  joute?: { turn: number; turns: number },
): SessionPlan {
  // A joute counts once, when its last turn is answered (ADR 0013).
  const jouteDone = joute !== undefined && joute.turn === joute.turns;
  return {
    ...plan,
    steps: plan.steps.map((step) => {
      // The notion's answers count through its path (recordSessionNotion).
      if (step.kind === "warmup" || step.kind === "notion") return step;
      const counts =
        step.kind === "repartie"
          ? step.format === "joute"
            ? exerciseType === "joute" && jouteDone
            : exerciseType === "flash-drill"
          : step.type === "talk"
            ? exerciseType === "speaking"
            : exerciseType === "production";
      return counts ? { ...step, done: step.done + 1 } : step;
    }),
  };
}

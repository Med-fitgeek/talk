// Spaced repetition and item statuses (specs/docs/pedagogy.md, "Répétition espacée" and
// "Transfert en production"; statuses in specs/docs/modules/03-vocabulaire.md).
import type { ReviewLogData } from "@talk/shared";
import { DefaultScheduler, type DefaultSchedulerCard, type Grade, Rating, State } from "ts-fsrs";

/** specs/CONTEXT.md: nouveau, en apprentissage, reconnu, acquis. */
export type ItemStatus = "new" | "learning" | "recognized" | "acquired";

/** One card of one corpus item (architecture.md, "ReviewState"). */
export interface ReviewState {
  itemId: string;
  /** e.g. "definition-to-word". */
  cardType: string;
  /** Serialised ts-fsrs card (default scheduler, FSRS-7). */
  fsrs: DefaultSchedulerCard;
  status: ItemStatus;
  /** First time the card was shown in a review; null while it is new (ADR 0010). */
  firstReviewedAt: Date | null;
  /** When valid productions happened; only the days count (Europe/Paris). */
  validProductions: Date[];
  /**
   * Last failed review or invalid production of this card, cleared by the next success. Recently
   * failed items come first in free production.
   */
  lastFailedAt: Date | null;
}

/** How the learner did on a review card (FSRS grades). */
export type ReviewGrade = "again" | "hard" | "good" | "easy";

const GRADES: Record<ReviewGrade, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

/** Scheduling, which needs the FSRS scheduler (created once, asynchronously). */
export interface Reviews {
  newReviewState(input: { itemId: string; cardType: string; now: Date }): ReviewState;
  /** Applies one review: FSRS schedules the next one, and the status follows. */
  recordReview(state: ReviewState, grade: ReviewGrade, now: Date): ReviewState;
}

export async function createReviews(): Promise<Reviews> {
  // No fuzz: the engine takes no randomness it is not given, so schedules are reproducible.
  const scheduler = await DefaultScheduler({ enableFuzz: false });
  return {
    newReviewState({ itemId, cardType, now }) {
      // A card id derived from the item, not a random one.
      const fsrs = scheduler.newCard({ now, cardId: `${itemId}:${cardType}` });
      return {
        itemId,
        cardType,
        fsrs,
        status: "new",
        firstReviewedAt: null,
        validProductions: [],
        lastFailedAt: null,
      };
    },
    recordReview(state, grade, now) {
      const { card } = scheduler.review({ card: state.fsrs, now, grade: GRADES[grade] });
      const firstReviewedAt = state.firstReviewedAt ?? now;
      const laterDay = parisDay.format(now) > parisDay.format(firstReviewedAt);
      return {
        ...state,
        fsrs: card,
        firstReviewedAt,
        lastFailedAt: grade === "again" ? now : null,
        status: statusAfterReview(state.status, card.state, laterDay),
      };
    },
  };
}

/**
 * ADR 0010. "Reconnu": a successful review on a calendar day (Europe/Paris) after the card was
 * first shown, the card being in the FSRS review phase; a success right after discovery does not
 * prove retention. A lapse sends it back to learning. "Acquis" comes from productions and is kept:
 * reviews still schedule the card.
 */
function statusAfterReview(previous: ItemStatus, state: State, laterDay: boolean): ItemStatus {
  if (previous === "acquired") return "acquired";
  return state === State.Review && laterDay ? "recognized" : "learning";
}

/** Production rubric scores (specs/docs/rubrics/production.md). */
export interface ProductionScores {
  exactitude: number;
  naturel: number;
  registre: number;
}

/** "Valide si Exactitude vaut au moins 2 et Naturel au moins 2": computed by the app, not by Claude. */
export function isValidProduction({ exactitude, naturel }: ProductionScores): boolean {
  return exactitude >= 2 && naturel >= 2;
}

/**
 * ADR 0010, rule 3: a technique is produced validly in a drill where it is imposed when Technique
 * and Pertinence are both at least 2 (a technique stuck on an off-topic answer does not count).
 */
export function isValidTechniqueProduction({
  technique,
  pertinence,
}: {
  technique?: number;
  pertinence: number;
}): boolean {
  return technique !== undefined && technique >= 2 && pertinence >= 2;
}

/** Valid productions on this many different days make an item acquired. */
const PRODUCTION_DAYS_TO_ACQUIRE = 2;

const parisDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The calendar day of `date` in Europe/Paris, as YYYY-MM-DD. */
export function parisDayOf(date: Date): string {
  return parisDay.format(date);
}

/** Applies one production; only a valid one counts towards "acquis", an invalid one is a failure. */
export function recordProduction(
  state: ReviewState,
  { valid, at }: { valid: boolean; at: Date },
): ReviewState {
  if (!valid) return { ...state, lastFailedAt: at };
  const validProductions = [...state.validProductions, at];
  const days = new Set(validProductions.map((date) => parisDay.format(date)));
  const status = days.size >= PRODUCTION_DAYS_TO_ACQUIRE ? "acquired" : state.status;
  return { ...state, validProductions, status, lastFailedAt: null };
}

/**
 * A card never reviewed is due only when a notion's path presented it (ADR 0019): from the day
 * after, in Paris.
 */
function isDue({ fsrs, firstReviewedAt }: ReviewState, now: Date): boolean {
  if (fsrs.reps > 0) return fsrs.dueAt.getTime() <= now.getTime();
  return firstReviewedAt !== null && parisDayOf(firstReviewedAt) < parisDayOf(now);
}

/**
 * Reviews due by `now`, most overdue first (pedagogy.md: due reviews come first, capped). New
 * cards are left out: introducing a notion is decided by the session composition.
 */
export function dueReviews(
  states: readonly ReviewState[],
  now: Date,
  { limit = Number.POSITIVE_INFINITY }: { limit?: number } = {},
): ReviewState[] {
  return states
    .filter((state) => isDue(state, now))
    .sort((a, b) => a.fsrs.dueAt.getTime() - b.fsrs.dueAt.getTime())
    .slice(0, limit);
}

/** The log line of one answer to a card, from its state before the answer. */
export function reviewLogEntry(state: ReviewState, grade: ReviewGrade, now: Date): ReviewLogData {
  return {
    itemId: state.itemId,
    cardType: state.cardType,
    reviewedAt: now,
    success: grade !== "again",
    firstPresentation: state.firstReviewedAt === null,
  };
}

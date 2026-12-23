// F-55: the indicators of pedagogy.md ("Indicateurs suivis"), one value per Paris week. Attempts
// made in a test are left out: the tests are compared with each other (ADR 0012).
import {
  ASSESSMENT_CONSTRAINT,
  type Attempt,
  type ItemStatus,
  ProductionEvaluation,
  ProductionSelfEvaluation,
  JouteTurnEvaluation,
  RepartieEvaluation,
  RepartieSelfEvaluation,
  type ReviewLogData,
  type Session,
  StructurationEvaluation,
  StructurationSelfEvaluation,
} from "@talk/shared";

import { rapiditeScore } from "./rapidite.ts";
import { isValidProduction, parisDayOf } from "./review.ts";
import { capConcision, prepScore } from "./speaking.ts";

const MAX_WEEKS = 12;
const DRILL_SECONDS = 20;

export type Series = (number | null)[];
type Criterion = "pertinence" | "ton" | "concision" | "effet" | "rapidite";

export interface WeeklyProgress {
  /** Mondays (YYYY-MM-DD), oldest first. */
  weeks: string[];
  repartie: Record<Criterion, Series>;
  /** Median delay of the drills before the first word or keystroke, by mode (not comparable). */
  latencyMs: { voice: Series; text: Series };
  wordsPerMinute: Series;
  structure: Series;
  /** Words and figures used correctly at least once, up to the end of each week. */
  activeVocabulary: number[];
  /** Share of reviews answered right, from 0 to 1. */
  retention: Series;
  /** Mean distance, in points, between the learner's scores and Claude's. */
  selfGap: Series;
  sessions: number[];
}

/** The Monday of the week of a YYYY-MM-DD day; calendar arithmetic only. */
function mondayOf(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

export const weekOf = (date: Date): string => mondayOf(parisDayOf(date));

function weeksUntil(first: string, last: string): string[] {
  const weeks: string[] = [];
  const date = new Date(`${last}T00:00:00Z`);
  while (weeks.length < MAX_WEEKS && date.toISOString().slice(0, 10) >= first) {
    weeks.unshift(date.toISOString().slice(0, 10));
    date.setUTCDate(date.getUTCDate() - 7);
  }
  return weeks;
}

const mean = (values: readonly number[]) =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

function median(values: readonly number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  return mean(sorted.slice(Math.floor((sorted.length - 1) / 2), Math.floor(sorted.length / 2) + 1));
}

/** The self-evaluation of an attempt against its evaluation, criterion by criterion. */
function selfGaps({ evaluation, selfEvaluation }: Attempt): number[] {
  const drill = RepartieEvaluation.safeParse(evaluation);
  const talk = StructurationEvaluation.safeParse(evaluation);
  const production = ProductionEvaluation.safeParse(evaluation);
  const own = (
    drill.success
      ? RepartieSelfEvaluation
      : talk.success
        ? StructurationSelfEvaluation
        : ProductionSelfEvaluation
  ).safeParse(selfEvaluation);
  const given = drill.data ?? talk.data ?? production.data;
  if (!own.success || !given) return [];
  const graded: Record<string, { score: number } | undefined> = talk.success
    ? { ...talk.data.criteria, concision: talk.data.concision }
    : given.criteria;
  const scores: Record<string, number | undefined> = own.data.scores;
  return Object.entries(scores).flatMap(([name, score]) => {
    const other = graded[name];
    return other && score !== undefined ? [Math.abs(other.score - score)] : [];
  });
}

function structureScore({ itemIds, evaluation, answerMode, metrics }: Attempt): number[] {
  const talk = StructurationEvaluation.safeParse(evaluation);
  if (!talk.success || !itemIds.includes("framework.prep")) return [];
  const { criteria, concision } = talk.data;
  const { durationMs = 0, targetMs = 60_000, cutAtLimit = false } = metrics;
  return [
    prepScore({
      cadre: criteria.cadre.score,
      clarte: criteria.clarte.score,
      appuis: criteria.appuis.score,
      enchainements: criteria.enchainements.score,
      concision: capConcision(concision.score, { answerMode, durationMs, targetMs, cutAtLimit }),
    }),
  ];
}

/** The repartie grades of an evaluated drill or joute turn; null for any other attempt. */
function repartieCriteria({ exerciseType, evaluation }: Attempt) {
  if (exerciseType === "flash-drill") {
    return RepartieEvaluation.safeParse(evaluation).data?.criteria ?? null;
  }
  if (exerciseType !== "joute") return null;
  return JouteTurnEvaluation.safeParse(evaluation).data?.criteria ?? null;
}

/** The chrono the turn was answered under. */
function timeLimitOf({ prompt }: Attempt): number {
  const found = prompt.constraints.find((c) => c.startsWith("timeLimitSeconds:"));
  return Number(found?.split(":")[1] ?? DRILL_SECONDS);
}

export function weeklyProgress({
  attempts,
  logs,
  sessions,
  now,
}: {
  attempts: readonly Attempt[];
  logs: readonly Pick<ReviewLogData, "reviewedAt" | "success" | "firstPresentation">[];
  sessions: readonly Pick<Session, "kind" | "day" | "endedAt">[];
  now: Date;
}): WeeklyProgress {
  const training = attempts.filter((a) => !a.prompt.constraints.includes(ASSESSMENT_CONSTRAINT));
  const daily = sessions.filter((s) => s.kind === "daily" && s.endedAt !== null);
  const current = weekOf(now);
  const first = [
    ...training.map((a) => weekOf(a.createdAt)),
    ...logs.map((l) => weekOf(l.reviewedAt)),
    ...daily.map((s) => mondayOf(s.day)),
    current,
  ].reduce((a, b) => (a < b ? a : b));
  const weeks = weeksUntil(first, current);
  const byWeek = weeks.map((week) => training.filter((a) => weekOf(a.createdAt) === week));

  // The turns of a joute are graded on the rubric of the drills (repartie-v1).
  const drills = byWeek.map((of) => of.flatMap((a) => repartieCriteria(a) ?? []));
  const criterion = (name: "pertinence" | "ton" | "concision" | "effet") =>
    drills.map((of) => mean(of.map((d) => d[name].score)));

  const latency = (mode: Attempt["answerMode"]) =>
    byWeek.map((of) =>
      median(
        of.flatMap((a) =>
          (a.exerciseType === "flash-drill" || repartieCriteria(a) !== null) &&
          a.answerMode === mode &&
          a.metrics.latencyMs !== null
            ? [a.metrics.latencyMs]
            : [],
        ),
      ),
    );

  const used = training.flatMap((a) => {
    const evaluation = ProductionEvaluation.safeParse(a.evaluation);
    if (!evaluation.success) return [];
    const { exactitude, naturel, registre } = evaluation.data.criteria;
    const valid = isValidProduction({
      exactitude: exactitude.score,
      naturel: naturel.score,
      registre: registre.score,
    });
    return valid ? a.itemIds.map((itemId) => ({ itemId, week: weekOf(a.createdAt) })) : [];
  });

  return {
    weeks,
    repartie: {
      pertinence: criterion("pertinence"),
      ton: criterion("ton"),
      concision: criterion("concision"),
      effet: criterion("effet"),
      // A drill left without an answer is never evaluated, and counts 0 (repartie-v1).
      rapidite: byWeek.map((of) =>
        mean(
          of.flatMap((a) => {
            const answered = a.answerText !== "";
            // A turn of a joute left before its end has no debrief, and is not plotted.
            const plotted =
              repartieCriteria(a) !== null || (a.exerciseType === "flash-drill" && !answered);
            if (!plotted) return [];
            const score = rapiditeScore({
              answered,
              latencyMs: a.metrics.latencyMs,
              timeLimitSeconds: a.exerciseType === "joute" ? timeLimitOf(a) : DRILL_SECONDS,
            });
            return score === null ? [] : [score];
          }),
        ),
      ),
    },
    latencyMs: { voice: latency("voice"), text: latency("text") },
    wordsPerMinute: byWeek.map((of) =>
      mean(
        of.flatMap((a) => (a.metrics.wordsPerMinute === null ? [] : [a.metrics.wordsPerMinute])),
      ),
    ),
    structure: byWeek.map((of) => mean(of.flatMap(structureScore))),
    activeVocabulary: weeks.map(
      (week) => new Set(used.filter((u) => u.week <= week).map((u) => u.itemId)).size,
    ),
    retention: weeks.map((week) =>
      mean(
        logs
          .filter((l) => !l.firstPresentation && weekOf(l.reviewedAt) === week)
          .map((l) => (l.success ? 1 : 0)),
      ),
    ),
    selfGap: byWeek.map((of) => mean(of.flatMap(selfGaps))),
    sessions: weeks.map((week) => daily.filter((s) => mondayOf(s.day) === week).length),
  };
}

/** Words and figures of status "acquired": what the PRD measures as active vocabulary. */
export function acquiredItems(states: readonly { itemId: string; status: ItemStatus }[]): number {
  return new Set(
    states
      .filter((s) => s.status === "acquired" && /^(word|figure)\./.test(s.itemId))
      .map((s) => s.itemId),
  ).size;
}

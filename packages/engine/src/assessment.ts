// F-54: the start test and the check-ups (ADR 0012). Nothing here touches FSRS, statuses,
// productions or the shortening of the talks.
import {
  type Assessment,
  type AssessmentAnswer,
  type AssessmentKind,
  type AssessmentScores,
  type Attempt,
  type CorpusEntry,
  type Form,
  RepartieEvaluation,
  StructurationEvaluation,
} from "@talk/shared";

import { rapiditeScore } from "./rapidite.ts";
import { parisDayOf } from "./review.ts";
import { capConcision, prepScore } from "./speaking.ts";
import { gradeTypedWord } from "./word-review.ts";

/** "Puis 28 jours après la fin du dernier test", counted in Paris days. */
const DAYS_BETWEEN_TESTS = 28;
const DRILL_SECONDS = 20;

export type AssessmentProposal =
  | { status: "due"; kind: AssessmentKind; form: Form }
  | { status: "resume"; assessment: Assessment }
  | { status: "results"; assessment: Assessment }
  | { status: "none" };

const daysBetween = (from: Date, to: Date) =>
  (Date.parse(parisDayOf(to)) - Date.parse(parisDayOf(from))) / 86_400_000;

/** What the home screen offers: never more than one thing, and never blocking. */
export function proposeAssessment(
  assessments: readonly Assessment[],
  now: Date,
): AssessmentProposal {
  const unfinished = assessments.find((a) => a.completedAt === null);
  if (unfinished) return { status: "resume", assessment: unfinished };
  const [last] = assessments
    .flatMap((a) => (a.completedAt === null ? [] : [{ a, at: a.completedAt }]))
    .sort((x, y) => y.at.getTime() - x.at.getTime());
  if (!last) return { status: "due", kind: "baseline", form: 1 };
  if (daysBetween(last.at, now) >= DAYS_BETWEEN_TESTS) {
    const form = ((last.a.form % 3) + 1) as Form;
    return { status: "due", kind: "monthly", form };
  }
  return last.a.scores === null ? { status: "results", assessment: last.a } : { status: "none" };
}

export type AssessmentItem = Extract<
  CorpusEntry,
  { kind: "scenario" | "topic" | "sentence" | "excerpt" }
>;

const ORDER: readonly AssessmentItem["kind"][] = ["scenario", "topic", "sentence", "excerpt"];

/** The items of a version, in the order of the test. */
export function assessmentItems(corpus: readonly CorpusEntry[], form: Form): AssessmentItem[] {
  return corpus
    .filter(
      (entry): entry is AssessmentItem =>
        (ORDER as readonly string[]).includes(entry.kind) &&
        entry.status === "validated" &&
        "form" in entry &&
        entry.form === form,
    )
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.id.localeCompare(b.id));
}

/** The first item without an answer: where an interrupted test resumes. */
export function nextAssessmentItem(
  items: readonly AssessmentItem[],
  assessment: Pick<Assessment, "attemptIds" | "answers">,
  attempts: readonly Pick<Attempt, "id" | "itemIds">[],
): AssessmentItem | null {
  const answered = new Set([
    ...assessment.answers.map((a) => a.itemId),
    ...attempts.filter((a) => assessment.attemptIds.includes(a.id)).flatMap((a) => a.itemIds),
  ]);
  return items.find((item) => !answered.has(item.id)) ?? null;
}

/** A vague sentence: any accepted dictionary form, with the tolerance of "définition vers mot". */
export function gradeSentence(accepted: readonly string[], answer: string): boolean {
  return accepted.some((form) => gradeTypedWord(form, answer) === "good");
}

const mean = (values: readonly number[]) =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

function median(values: readonly number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.slice(
    Math.floor((sorted.length - 1) / 2),
    Math.floor(sorted.length / 2) + 1,
  );
  return mean(middle);
}

type RepartieCriterion = "pertinence" | "ton" | "concision" | "effet";

/**
 * The aggregates of a finished test; null while an answer has no evaluation. An exercise left
 * without an answer is not evaluated: it scores 0.
 */
export function assessmentScores({
  attempts,
  answers,
}: {
  /** The drills and talks of the test. */
  attempts: readonly Pick<
    Attempt,
    "exerciseType" | "answerMode" | "answerText" | "metrics" | "evaluation"
  >[];
  answers: readonly AssessmentAnswer[];
}): AssessmentScores | null {
  const drills: { grades: Record<RepartieCriterion, number>; rapidite: number | null }[] = [];
  const talks: number[] = [];
  for (const attempt of attempts) {
    const answered = attempt.answerText !== "";
    if (attempt.exerciseType === "flash-drill") {
      const rapidite = rapiditeScore({
        answered,
        latencyMs: attempt.metrics.latencyMs,
        timeLimitSeconds: DRILL_SECONDS,
      });
      if (!answered) {
        drills.push({ grades: { pertinence: 0, ton: 0, concision: 0, effet: 0 }, rapidite });
        continue;
      }
      const evaluation = RepartieEvaluation.safeParse(attempt.evaluation);
      if (!evaluation.success) return null;
      const { pertinence, ton, concision, effet } = evaluation.data.criteria;
      drills.push({
        grades: {
          pertinence: pertinence.score,
          ton: ton.score,
          concision: concision.score,
          effet: effet.score,
        },
        rapidite,
      });
    } else if (attempt.exerciseType === "speaking") {
      if (!answered) {
        talks.push(0);
        continue;
      }
      const evaluation = StructurationEvaluation.safeParse(attempt.evaluation);
      if (!evaluation.success) return null;
      const { criteria, concision } = evaluation.data;
      const { durationMs = 0, targetMs = 60_000, cutAtLimit = false } = attempt.metrics;
      talks.push(
        prepScore({
          cadre: criteria.cadre.score,
          clarte: criteria.clarte.score,
          appuis: criteria.appuis.score,
          enchainements: criteria.enchainements.score,
          concision: capConcision(concision.score, {
            answerMode: attempt.answerMode,
            durationMs,
            targetMs,
            cutAtLimit,
          }),
        }),
      );
    }
  }
  const criterion = (name: RepartieCriterion) => mean(drills.map((d) => d.grades[name])) ?? 0;
  const known = (values: readonly (number | null)[]) => values.filter((v) => v !== null);
  const right = (prefix: string) => {
    const of = answers.filter((a) => a.itemId.startsWith(prefix));
    return { correct: of.filter((a) => a.correct).length, total: of.length };
  };
  return {
    repartie: {
      pertinence: criterion("pertinence"),
      ton: criterion("ton"),
      concision: criterion("concision"),
      effet: criterion("effet"),
      rapidite: mean(known(drills.map((d) => d.rapidite))),
    },
    structure: mean(talks) ?? 0,
    // The delay of the drills only (PRD, section 3).
    latencyMs: median(
      known(
        attempts.filter((a) => a.exerciseType === "flash-drill").map((a) => a.metrics.latencyMs),
      ),
    ),
    wordsPerMinute: mean(known(attempts.map((a) => a.metrics.wordsPerMinute))),
    sentences: right("sentence."),
    excerpts: right("excerpt."),
  };
}

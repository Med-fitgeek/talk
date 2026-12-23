import { capConcision, prepScore, type TalkGrades } from "@talk/engine";
import {
  ASSESSMENT_CONSTRAINT,
  type Attempt,
  type AnswerMode,
  StructurationEvaluation,
} from "@talk/shared";

import type { TalkAnswer } from "./TimedTalk.tsx";

/** The criteria in the order of the rubric. */
export const TALK_CRITERIA = ["cadre", "clarte", "appuis", "concision", "enchainements"] as const;
export type TalkCriterion = (typeof TALK_CRITERIA)[number];

/**
 * The evaluation's grades with the time cap applied (ADR 0011). The stored evaluation keeps what
 * Claude answered; every use of the grades goes through here.
 */
export function talkGrades(
  { criteria, concision }: StructurationEvaluation,
  answer: Pick<TalkAnswer, "answerMode" | "metrics">,
): TalkGrades {
  return {
    cadre: criteria.cadre.score,
    clarte: criteria.clarte.score,
    appuis: criteria.appuis.score,
    concision: capConcision(concision.score, { answerMode: answer.answerMode, ...answer.metrics }),
    enchainements: criteria.enchainements.score,
  };
}

/** What the 30 s rule reads of an evaluated talk. */
export interface PastTalk {
  answerMode: AnswerMode;
  targetMs: number;
  score: number;
}

export function pastTalk(
  evaluation: StructurationEvaluation,
  answer: Pick<TalkAnswer, "answerMode" | "metrics">,
): PastTalk {
  const score = prepScore(talkGrades(evaluation, answer));
  return { answerMode: answer.answerMode, targetMs: answer.metrics.targetMs, score };
}

/**
 * The evaluated talks among stored attempts, in the order given (newest first). Those of a test do
 * not count towards shortening the talks (ADR 0012).
 */
export function pastTalks(attempts: readonly Attempt[]): PastTalk[] {
  return attempts.flatMap((attempt) => {
    const evaluation = StructurationEvaluation.safeParse(attempt.evaluation);
    const { durationMs, targetMs, cutAtLimit } = attempt.metrics;
    if (attempt.exerciseType !== "speaking" || !evaluation.success) return [];
    if (attempt.prompt.constraints.includes(ASSESSMENT_CONSTRAINT)) return [];
    if (durationMs === undefined || targetMs === undefined) return [];
    const metrics = { ...attempt.metrics, durationMs, targetMs, cutAtLimit: cutAtLimit === true };
    return [pastTalk(evaluation.data, { answerMode: attempt.answerMode, metrics })];
  });
}

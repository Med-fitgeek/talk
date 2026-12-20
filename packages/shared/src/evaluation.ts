import { z } from "zod";

import { Register, Scenario, Technique } from "./content.ts";

// Evaluator outputs (specs/content/schemas.md, "Sorties des évaluateurs").

export const Score = z.number().int().min(0).max(3);
export const Criterion = z.object({ score: Score, justification: z.string().min(1) });
export type Criterion = z.infer<typeof Criterion>;

export const RepartieEvaluation = z.object({
  rubricVersion: z.literal("repartie-v1"),
  criteria: z.object({
    pertinence: Criterion,
    ton: Criterion,
    concision: Criterion,
    effet: Criterion,
    technique: Criterion.optional(), // only when a technique is imposed
  }),
  // "rapidite" is measured by the app, never by Claude.
  detectedTechniques: z.array(z.string()),
  improvement: z.string().min(1),
  modelAnswers: z
    .array(z.object({ technique: z.string(), text: z.string().min(1) }))
    .min(2)
    .max(3),
  privacyFlag: z.boolean(), // true if the answer seems to contain confidential data
});
export type RepartieEvaluation = z.infer<typeof RepartieEvaluation>;

/**
 * F-61: the learner's own scores on the same rubric, before seeing the evaluation. "rapidite" is
 * measured, so it is not self-assessed; "technique" only when a technique is imposed.
 */
export const RepartieSelfEvaluation = z.object({
  rubricVersion: z.literal("repartie-v1"),
  scores: z.object({
    pertinence: Score,
    ton: Score,
    concision: Score,
    effet: Score,
    technique: Score.optional(),
  }),
});
export type RepartieSelfEvaluation = z.infer<typeof RepartieSelfEvaluation>;

/** The parts of a technique card the evaluator needs (prompts.md rule 4: corpus injected). */
export const TechniqueCard = Technique.pick({
  id: true,
  name: true,
  principle: true,
  whenToUse: true,
  whenToAvoid: true,
});
export type TechniqueCard = z.infer<typeof TechniqueCard>;

export const ScenarioCard = Scenario.pick({ id: true, context: true, theirLine: true }).extend({
  register: Register,
});
export type ScenarioCard = z.infer<typeof ScenarioCard>;

/** POST /evaluate for a flash drill. The client sends the corpus the call needs (architecture). */
export const FlashDrillEvaluateRequest = z.object({
  exerciseType: z.literal("flash-drill"),
  rubricVersion: z.literal("repartie-v1"),
  scenario: ScenarioCard,
  /** Cards of the techniques the learner knows; model answers must use these. */
  techniques: z.array(TechniqueCard).min(1).max(20),
  /** Set for a drill with an imposed technique; must be one of `techniques`. */
  imposedTechniqueId: z.string().nullable(),
  timeLimitSeconds: z.number().int().min(5).max(120),
  answer: z.string().min(1).max(2000),
  /** Measured by the app and passed in; Claude does not grade them (prompts.md rule 5). */
  metrics: z.object({
    latencyMs: z.number().int().nonnegative().nullable(),
    wordsPerMinute: z.number().nonnegative().nullable(),
  }),
});
export type FlashDrillEvaluateRequest = z.infer<typeof FlashDrillEvaluateRequest>;

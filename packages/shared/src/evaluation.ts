import { z } from "zod";

import { Figure, Framework, Register, Scenario, Technique, Topic, Word } from "./content.ts";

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

/** The parts of a figure the evaluator needs. */
export const FigureItemCard = Figure.pick({
  kind: true,
  id: true,
  name: true,
  definition: true,
  effect: true,
  conversationExamples: true,
  confusions: true,
});
export type FigureItemCard = z.infer<typeof FigureItemCard>;

/** POST /evaluate for a flash drill. The client sends the corpus the call needs (architecture). */
export const FlashDrillEvaluateRequest = z.object({
  exerciseType: z.literal("flash-drill"),
  rubricVersion: z.literal("repartie-v1"),
  scenario: ScenarioCard,
  /** Cards of the techniques the learner knows; model answers must use these. */
  techniques: z.array(TechniqueCard).min(1).max(20),
  /** Set for a drill with an imposed technique; must be one of `techniques`. */
  imposedTechniqueId: z.string().nullable(),
  /** The figure to answer with, in the last step of a notion's path (ADR 0019). */
  imposedFigure: FigureItemCard.optional(),
  /** null without a chrono: steps 3 and 4 of a technique's path (ADR 0022). */
  timeLimitSeconds: z.number().int().min(5).max(120).nullable(),
  /** A transcript carries no silence, so the grader must know. Optional: older apps omit it. */
  answerMode: z.enum(["text", "voice"]).optional(),
  answer: z.string().min(1).max(2000),
  /** Measured by the app and passed in; Claude does not grade them (prompts.md rule 5). */
  metrics: z.object({
    latencyMs: z.number().int().nonnegative().nullable(),
    wordsPerMinute: z.number().nonnegative().nullable(),
  }),
});
export type FlashDrillEvaluateRequest = z.infer<typeof FlashDrillEvaluateRequest>;

// Free production of a word or a figure (T2.4b, F-41; rubric production-v1).

export const ProductionEvaluation = z.object({
  rubricVersion: z.literal("production-v1"),
  criteria: z.object({ exactitude: Criterion, naturel: Criterion, registre: Criterion }),
  /** Proposed when Exactitude is under 2. */
  correction: z.string().nullable(),
  /** A more natural use of the word or figure. */
  betterExample: z.string().min(1),
  privacyFlag: z.boolean(),
});
export type ProductionEvaluation = z.infer<typeof ProductionEvaluation>;

/** F-61: the learner's own scores on the same rubric, before seeing the evaluation. */
export const ProductionSelfEvaluation = z.object({
  rubricVersion: z.literal("production-v1"),
  scores: z.object({ exactitude: Score, naturel: Score, registre: Score }),
});
export type ProductionSelfEvaluation = z.infer<typeof ProductionSelfEvaluation>;

/** The register a production is asked in (specs/docs/modules/03-vocabulaire.md). */
export const ProductionRegister = z.enum(["courant", "soutenu", "professionnel"]);
export type ProductionRegister = z.infer<typeof ProductionRegister>;

/** The parts of the item the evaluator needs (prompts.md rule 4: corpus injected). */
export const ProductionItemCard = z.discriminatedUnion("kind", [
  Word.pick({
    kind: true,
    id: true,
    form: true,
    partOfSpeech: true,
    definition: true,
    register: true,
    nuances: true,
    examples: true,
    commonMistakes: true,
  }),
  FigureItemCard,
]);
export type ProductionItemCard = z.infer<typeof ProductionItemCard>;

/** The card of a corpus word or figure: only the fields the request carries. */
export function productionItemCard(
  item: z.infer<typeof Word> | z.infer<typeof Figure>,
): ProductionItemCard {
  if (item.kind === "word") {
    const { kind, id, form, partOfSpeech, definition, register } = item;
    const { nuances, examples, commonMistakes } = item;
    return {
      kind,
      id,
      form,
      partOfSpeech,
      definition,
      register,
      nuances,
      examples,
      commonMistakes,
    };
  }
  const { kind, id, name, definition, effect, conversationExamples, confusions } = item;
  return { kind, id, name, definition, effect, conversationExamples, confusions };
}

export const MAX_PRODUCTION_LENGTH = 1000;

/** POST /evaluate for a free production. */
export const ProductionEvaluateRequest = z.object({
  exerciseType: z.literal("production"),
  rubricVersion: z.literal("production-v1"),
  item: ProductionItemCard,
  register: ProductionRegister,
  /** The topic given or chosen for the sentence, in a notion's path (ADR 0019). */
  topic: z.string().min(1).max(200).optional(),
  answer: z.string().min(1).max(MAX_PRODUCTION_LENGTH),
});
export type ProductionEvaluateRequest = z.infer<typeof ProductionEvaluateRequest>;

// Timed talk on an imposed framework (T3.2b, F-31; rubric structuration-v1).

export const StructurationEvaluation = z.object({
  rubricVersion: z.literal("structuration-v1"),
  criteria: z.object({
    cadre: Criterion,
    clarte: Criterion,
    appuis: Criterion,
    enchainements: Criterion,
  }),
  // "concision et temps": Claude grades the length of what was said, the app caps it on time.
  concision: Criterion,
  /** Framework step key -> the excerpt of the answer for that step, or null when it is missing. */
  breakdown: z.record(z.string(), z.string().nullable()),
  improvement: z.string().min(1),
  /** The learner's ideas, restructured along the framework. */
  restructured: z.string().min(1),
  privacyFlag: z.boolean(),
});
export type StructurationEvaluation = z.infer<typeof StructurationEvaluation>;

/** F-61: the learner's own scores on the same rubric, before seeing the evaluation. */
export const StructurationSelfEvaluation = z.object({
  rubricVersion: z.literal("structuration-v1"),
  scores: z.object({
    cadre: Score,
    clarte: Score,
    appuis: Score,
    concision: Score,
    enchainements: Score,
  }),
});
export type StructurationSelfEvaluation = z.infer<typeof StructurationSelfEvaluation>;

export const MAX_TALK_LENGTH = 4000;

/** POST /evaluate for a timed talk. */
export const StructurationEvaluateRequest = z.object({
  exerciseType: z.literal("speaking"),
  rubricVersion: z.literal("structuration-v1"),
  framework: z.object({
    id: Framework.shape.id,
    name: Framework.shape.name,
    steps: Framework.shape.steps,
  }),
  topic: Topic.pick({ id: true, question: true }),
  answerMode: z.enum(["text", "voice"]),
  answer: z.string().min(1).max(MAX_TALK_LENGTH),
  /** Measured by the app and passed in; Claude does not grade them (prompts.md rule 5). */
  metrics: z.object({
    durationMs: z.number().int().nonnegative(),
    targetMs: z.number().int().positive(),
  }),
});
export type StructurationEvaluateRequest = z.infer<typeof StructurationEvaluateRequest>;

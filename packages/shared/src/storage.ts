import { z } from "zod";

import { ModuleId } from "./content.ts";
import { Transcript } from "./transcription.ts";

// Local data model (specs/docs/architecture.md, "Modèle de données"). Stored on the device only
// (ADR 0002). Every record carries id, profileId, createdAt and updatedAt.

/** Exercise formats (specs/CONTEXT.md). The list grows with each format the app ships. */
export const EXERCISE_TYPES = ["flash-drill", "production", "speaking"] as const;
export const ExerciseType = z.enum(EXERCISE_TYPES);
export type ExerciseType = z.infer<typeof ExerciseType>;

export const AnswerMode = z.enum(["text", "voice"]);
export type AnswerMode = z.infer<typeof AnswerMode>;

const Record = z.object({
  id: z.uuid(),
  profileId: z.uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// F-03
export const Profile = Record.extend({
  displayName: z.string().max(60),
  sessionMinutes: z.union([z.literal(10), z.literal(15)]),
  /** "HH:mm", Europe/Paris; null when the daily reminder is off (F-52). */
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  defaultAnswerMode: AnswerMode,
  opponentVoice: z.boolean(),
  /** Current level per module. */
  levels: z.record(ModuleId, z.number().int().min(1)),
  privacyAcknowledgedAt: z.date().nullable(),
});
export type Profile = z.infer<typeof Profile>;

/** Fields a user can change; ids and dates are managed by the store. */
export const ProfileSettings = Profile.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
});
export type ProfileSettings = z.infer<typeof ProfileSettings>;

export const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  displayName: "",
  sessionMinutes: 10,
  reminderTime: null,
  defaultAnswerMode: "voice",
  opponentVoice: true,
  levels: { repartie: 1, structuration: 1, vocabulaire: 1, figures: 1, aisance: 1 },
  privacyAcknowledgedAt: null,
};

export const Attempt = Record.extend({
  /** null in free mode (F-51). */
  sessionId: z.string().nullable(),
  exerciseType: ExerciseType,
  /** Corpus items the exercise used, e.g. "scenario.oui-ou-non". */
  itemIds: z.array(z.string()),
  prompt: z.object({
    situation: z.string(),
    instruction: z.string(),
    constraints: z.array(z.string()),
  }),
  answerMode: AnswerMode,
  /** Corrected transcript or typed answer. */
  answerText: z.string(),
  transcript: Transcript.nullable(),
  metrics: z.object({
    latencyMs: z.number().int().nonnegative().nullable(),
    wordsPerMinute: z.number().nonnegative().nullable(),
    /** Timed talks (F-31): how long the answer took, the time aimed at, and whether it was cut. */
    durationMs: z.number().int().nonnegative().optional(),
    targetMs: z.number().int().positive().optional(),
    cutAtLimit: z.boolean().optional(),
  }),
  // null = the attempt has not been evaluated yet (evaluation, promptVersion, rubricVersion, model).
  /** Validated evaluator output, typed per rubric (RepartieEvaluation for flash drills). */
  evaluation: z.record(z.string(), z.unknown()).nullable(),
  /** F-61: the learner's own scores, given before seeing the evaluation. */
  selfEvaluation: z.record(z.string(), z.unknown()).nullable(),
  /** Marked "unfair" by the user (F-62). */
  disputed: z.boolean(),
  /** Prompt that produced the evaluation, e.g. "repartie-evaluate@2". */
  promptVersion: z.string().nullable(),
  rubricVersion: z.string().nullable(),
  /** Model that produced the evaluation; null until it exists. */
  model: z.string().nullable(),
});
export type Attempt = z.infer<typeof Attempt>;

export const NewAttempt = Attempt.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
});
export type NewAttempt = z.infer<typeof NewAttempt>;

/** What may change after an attempt is recorded. */
export const AttemptUpdate = Attempt.pick({
  evaluation: true,
  selfEvaluation: true,
  disputed: true,
  promptVersion: true,
  rubricVersion: true,
  model: true,
}).partial();
export type AttemptUpdate = z.infer<typeof AttemptUpdate>;

// ReviewState (architecture.md; statuses and rules in ADR 0010). One record per card of an item.
export const ItemStatus = z.enum(["new", "learning", "recognized", "acquired"]);
export type ItemStatus = z.infer<typeof ItemStatus>;

/**
 * The serialised ts-fsrs card. Only the fields the app reads are checked; the rest of the
 * scheduler's card is kept as it is.
 */
export const FsrsCard = z.looseObject({
  dueAt: z.date(),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  state: z.number().int(),
});
export type FsrsCard = z.infer<typeof FsrsCard>;

export const ReviewStateRecord = Record.extend({
  /** Corpus item, e.g. "technique.reformuler". */
  itemId: z.string(),
  /** e.g. "example-to-technique". */
  cardType: z.string(),
  fsrs: FsrsCard,
  status: ItemStatus,
  firstReviewedAt: z.date().nullable(),
  validProductions: z.array(z.date()),
  /** Absent from records written before free production (T2.4b). */
  lastFailedAt: z.date().nullable().default(null),
});
export type ReviewStateRecord = z.infer<typeof ReviewStateRecord>;

/** What the engine produces; ids and dates are managed by the store. */
export const ReviewStateData = ReviewStateRecord.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
});
export type ReviewStateData = z.infer<typeof ReviewStateData>;

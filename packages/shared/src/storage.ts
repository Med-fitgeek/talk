import { z } from "zod";

import { Form, ModuleId, Register } from "./content.ts";
import { NotebookText } from "./notebook.ts";
import { Transcript } from "./transcription.ts";

// Local data model (specs/docs/architecture.md, "Modèle de données"). Stored on the device only
// (ADR 0002). Every record carries id, profileId, createdAt and updatedAt.

/** Exercise formats (specs/CONTEXT.md). The list grows with each format the app ships. */
export const EXERCISE_TYPES = ["flash-drill", "production", "speaking", "joute"] as const;
export const ExerciseType = z.enum(EXERCISE_TYPES);
export type ExerciseType = z.infer<typeof ExerciseType>;

/** Marks, among its constraints, an attempt made in a test (ADR 0012). */
export const ASSESSMENT_CONSTRAINT = "assessment";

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
  /** The theme chosen in the settings (ADR 0020); absent means "auto", which follows the device. */
  theme: z.enum(["auto", "light", "dark"]).optional(),
  /** Current level per module. */
  levels: z.record(ModuleId, z.number().int().min(1)),
  /** When the current repartie level opened; absent at level 1. */
  repartieLevelSince: z.date().optional(),
  /** The last repartie level whose opening the learner has seen (F-24); 1 when absent. */
  seenRepartieLevel: z.number().int().min(1).optional(),
  privacyAcknowledgedAt: z.date().nullable(),
  /** The learning method the progress was made under (F-45); absent before ADR 0019. */
  method: z.number().int().min(1).optional(),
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

/** ADR 0019: progress made under an earlier method is erased, with the learner's consent. */
export const CURRENT_METHOD = 2;

export const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  displayName: "",
  sessionMinutes: 10,
  reminderTime: null,
  defaultAnswerMode: "voice",
  opponentVoice: true,
  levels: { repartie: 1, structuration: 1, vocabulaire: 1, figures: 1, aisance: 1 },
  privacyAcknowledgedAt: null,
  method: CURRENT_METHOD,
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
  /** Set on the turns of a joute, which it links together (ADR 0013). */
  joute: z
    .object({
      id: z.uuid(),
      turn: z.number().int().min(1).max(6),
      turns: z.union([z.literal(4), z.literal(6)]),
    })
    .optional(),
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

// ReviewLog (architecture.md): one line per answer to a card, for the retention rate and the
// streak.
export const ReviewLogRecord = Record.extend({
  itemId: z.string(),
  cardType: z.string(),
  reviewedAt: z.date(),
  success: z.boolean(),
  /** The card's first presentation, left out of the retention rate. */
  firstPresentation: z.boolean(),
});
export type ReviewLogRecord = z.infer<typeof ReviewLogRecord>;

export const ReviewLogData = ReviewLogRecord.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
});
export type ReviewLogData = z.infer<typeof ReviewLogData>;

// Session (architecture.md; "Composition d'une session quotidienne" in pedagogy.md).

const CardRef = z.object({ itemId: z.string(), cardType: z.string() });
export type CardRef = z.infer<typeof CardRef>;

/** What the production step is made of: a timed talk, or productions of words and figures. */
export const ProductionType = z.enum(["talk", "items"]);
export type ProductionType = z.infer<typeof ProductionType>;

const Count = z.number().int().nonnegative();

/** A step of the plan: what is planned, and what is done of it. */
export const SessionStep = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("warmup"),
    cards: z.array(CardRef),
    /** The new notion, read before its cards. */
    newItem: z.object({ itemId: z.string(), cardTypes: z.array(z.string()) }).nullable(),
    done: z.array(CardRef),
  }),
  z.object({
    kind: z.literal("production"),
    type: ProductionType,
    count: Count,
    done: Count,
  }),
  // The path of the day's notion (ADR 0019); count 0 once the day's discovery went elsewhere.
  z.object({ kind: z.literal("notion"), itemId: z.string(), count: Count, done: Count }),
  // Drills, counted one by one, unless it is a joute, counted once whole (ADR 0013).
  z.object({
    kind: z.literal("repartie"),
    format: z.literal("joute").optional(),
    count: Count,
    done: Count,
  }),
]);
export type SessionStep = z.infer<typeof SessionStep>;

export const SessionPlan = z.object({
  minutes: Profile.shape.sessionMinutes,
  /** In the order they are done; a step without content is left out. The closing is not a step. */
  steps: z.array(SessionStep),
});
export type SessionPlan = z.infer<typeof SessionPlan>;

export const SessionKind = z.enum(["daily", "weekend", "free", "assessment"]);
export type SessionKind = z.infer<typeof SessionKind>;

export const Session = Record.extend({
  kind: SessionKind,
  /** Calendar day in Paris, YYYY-MM-DD. */
  day: z.iso.date(),
  plan: SessionPlan,
  startedAt: z.date(),
  /** null as long as the session is not finished; an abandoned one stays so. */
  endedAt: z.date().nullable(),
  attemptIds: z.array(z.string()),
});
export type Session = z.infer<typeof Session>;

export const NewSession = Session.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
});
export type NewSession = z.infer<typeof NewSession>;

export const SessionUpdate = Session.pick({
  plan: true,
  endedAt: true,
  attemptIds: true,
}).partial();
export type SessionUpdate = z.infer<typeof SessionUpdate>;

// Assessment (architecture.md, ADR 0012): the start test and the check-ups.

const Mean = z.number().min(0).max(3);
const Right = z.object({ correct: Count, total: Count });

/** One aggregate per indicator a test measures (pedagogy.md, "Indicateurs suivis"). */
export const AssessmentScores = z.object({
  /** Mean grade of each repartie criterion over the drills; "rapidite" is measured by the app. */
  repartie: z.object({
    pertinence: Mean,
    ton: Mean,
    concision: Mean,
    effet: Mean,
    rapidite: Mean.nullable(),
  }),
  /** Mean structure score of the talks. */
  structure: Mean,
  /** Median delay before the first word or keystroke. */
  latencyMs: z.number().nonnegative().nullable(),
  wordsPerMinute: z.number().nonnegative().nullable(),
  sentences: Right,
  excerpts: Right,
});
export type AssessmentScores = z.infer<typeof AssessmentScores>;

export const AssessmentKind = z.enum(["baseline", "monthly"]);
export type AssessmentKind = z.infer<typeof AssessmentKind>;

/** A sentence or an excerpt answered, graded on the device. */
export const AssessmentAnswer = z.object({
  itemId: z.string(),
  answer: z.string(),
  correct: z.boolean(),
});
export type AssessmentAnswer = z.infer<typeof AssessmentAnswer>;

export const Assessment = Record.extend({
  kind: AssessmentKind,
  form: Form,
  /** Chosen at the start, for the whole test. */
  answerMode: AnswerMode,
  /** Drills and talks. */
  attemptIds: z.array(z.string()),
  answers: z.array(AssessmentAnswer),
  completedAt: z.date().nullable(),
  /** null as long as an evaluation is missing. */
  scores: AssessmentScores.nullable(),
});
export type Assessment = z.infer<typeof Assessment>;

export const NewAssessment = Assessment.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
});
export type NewAssessment = z.infer<typeof NewAssessment>;

export const AssessmentUpdate = Assessment.pick({
  attemptIds: true,
  answers: true,
  completedAt: true,
  scores: true,
}).partial();
export type AssessmentUpdate = z.infer<typeof AssessmentUpdate>;

// EscalierEntry (architecture.md, F-23): a real situation, anonymized, and its variants.
export const EscalierEntry = Record.extend({
  ...NotebookText.shape,
  register: Register,
  /** Scenarios generated from the entry, played as drills. */
  variants: z.array(z.object({ id: z.string(), context: z.string(), theirLine: z.string() })),
  /** When the learner validated the anonymized version. */
  anonymizedAt: z.date(),
});
export type EscalierEntry = z.infer<typeof EscalierEntry>;

export const NewEscalierEntry = EscalierEntry.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
});
export type NewEscalierEntry = z.infer<typeof NewEscalierEntry>;

// NotionPath (ADR 0019): how many of the five steps of a notion are done.
export const NotionPathRecord = Record.extend({
  itemId: z.string(),
  done: Count.max(5),
});
export type NotionPathRecord = z.infer<typeof NotionPathRecord>;

export const NotionPathData = NotionPathRecord.pick({ itemId: true, done: true });
export type NotionPathData = z.infer<typeof NotionPathData>;

// Export (architecture.md, "Export"; F-04): every table of the device.
export const BackupData = z.object({
  profile: Profile,
  attempts: z.array(Attempt),
  reviewStates: z.array(ReviewStateRecord),
  reviewLogs: z.array(ReviewLogRecord),
  sessions: z.array(Session),
  assessments: z.array(Assessment),
  /** Absent from the files written before the notebook (T5.4). */
  escalierEntries: z.array(EscalierEntry).default([]),
  /** Absent from the files written before the notion paths (ADR 0019). */
  notionPaths: z.array(NotionPathRecord).default([]),
});
export type BackupData = z.infer<typeof BackupData>;

export const BACKUP_FORMAT_VERSION = 1;

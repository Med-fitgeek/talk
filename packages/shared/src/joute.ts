import { z } from "zod";

import { Persona } from "./content.ts";
import { Criterion, TechniqueCard } from "./evaluation.ts";

// The joute (F-21, ADR 0013). The server stores nothing: each call carries the character, the
// cards and the whole exchange.

export const PersonaCard = Persona.pick({
  id: true,
  name: true,
  role: true,
  register: true,
  hiddenGoal: true,
  style: true,
  aggressiveness: true,
});
export type PersonaCard = z.infer<typeof PersonaCard>;

export const JouteExchange = z.object({
  /** What the character said. */
  line: z.string().min(1).max(600),
  /** Empty when the time ran out without an answer. */
  answer: z.string().max(2000),
});
export type JouteExchange = z.infer<typeof JouteExchange>;

/**
 * POST /joute, sent after each answer: the character replies while turns remain, and the last
 * answer brings the debrief.
 */
export const JouteRequest = z
  .object({
    persona: PersonaCard,
    turns: z.union([z.literal(4), z.literal(6)]),
    /** Chrono of one turn. */
    timeLimitSeconds: z.number().int().min(5).max(120),
    /** Cards of the techniques the learner knows, for the debrief. */
    techniques: z.array(TechniqueCard).min(1).max(20),
    exchanges: z.array(JouteExchange).min(1).max(6),
  })
  .refine((r) => r.exchanges.length <= r.turns, {
    path: ["exchanges"],
    error: "More exchanges than turns",
  });
export type JouteRequest = z.infer<typeof JouteRequest>;

/** One turn on repartie-v1; the app adds "rapidite", which it measures. */
export const JouteTurnGrade = z.object({
  turn: z.number().int().min(1).max(6),
  criteria: z.object({
    pertinence: Criterion,
    ton: Criterion,
    concision: Criterion,
    effet: Criterion,
  }),
  detectedTechniques: z.array(z.string()),
});
export type JouteTurnGrade = z.infer<typeof JouteTurnGrade>;

export const JouteDebrief = z.object({
  rubricVersion: z.literal("repartie-v1"),
  turns: z.array(JouteTurnGrade).min(1).max(6),
  /** A better version of the weakest reply. */
  bestVersion: z.object({
    turn: z.number().int().min(1).max(6),
    technique: z.string(),
    text: z.string().min(1),
  }),
  /** One thing to try in the next joute. */
  tip: z.string().min(1),
  privacyFlag: z.boolean(),
});
export type JouteDebrief = z.infer<typeof JouteDebrief>;

/** What one turn's attempt keeps of the debrief (ADR 0013). */
export const JouteTurnEvaluation = JouteTurnGrade.omit({ turn: true }).extend({
  rubricVersion: z.literal("repartie-v1"),
  /** The debrief's one tip, on every turn. */
  tip: z.string().min(1),
  /** On the weakest turn only. */
  betterVersion: z.object({ technique: z.string(), text: z.string().min(1) }).optional(),
  privacyFlag: z.boolean(),
});
export type JouteTurnEvaluation = z.infer<typeof JouteTurnEvaluation>;

// The end of the server-sent events of POST /joute; "delta" and "retry" are those of /evaluate.
// The deltas of a reply are the character's line itself; those of a debrief are only a preview.
export const JouteDone = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("reply"),
    reply: z.string().min(1),
    promptVersion: z.string(),
    model: z.string(),
  }),
  z.object({
    kind: z.literal("debrief"),
    debrief: JouteDebrief,
    promptVersion: z.string(),
    rubricVersion: z.string(),
    model: z.string(),
  }),
]);
export type JouteDone = z.infer<typeof JouteDone>;

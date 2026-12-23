// F-62: the evaluations the learner marked "unfair", as exported to feed the prompts' anchors
// (ADR 0013, "Contestation").
import { z } from "zod";

import { Attempt } from "./storage.ts";

export const DisputedCase = Attempt.pick({
  exerciseType: true,
  itemIds: true,
  prompt: true,
  answerMode: true,
  answerText: true,
  metrics: true,
  evaluation: true,
  selfEvaluation: true,
  promptVersion: true,
  rubricVersion: true,
  model: true,
}).extend({
  /** A turn of a joute is read with the whole exchange. */
  joute: z
    .object({
      turn: z.number().int(),
      turns: z.number().int(),
      exchanges: z.array(z.object({ line: z.string(), answer: z.string() })),
    })
    .optional(),
});
export type DisputedCase = z.infer<typeof DisputedCase>;

export const DisputeExport = z.object({
  kind: z.literal("talk-disputes"),
  formatVersion: z.literal(1),
  exportedAt: z.iso.datetime(),
  cases: z.array(DisputedCase),
});
export type DisputeExport = z.infer<typeof DisputeExport>;

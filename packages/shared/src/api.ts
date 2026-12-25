import { z } from "zod";

import {
  FlashDrillEvaluateRequest,
  ProductionEvaluateRequest,
  ProductionEvaluation,
  RepartieEvaluation,
  StructurationEvaluateRequest,
  StructurationEvaluation,
} from "./evaluation.ts";

// Error codes the API returns in `{ error: code }` bodies. The web app maps them to French messages.
export const API_ERROR_CODES = [
  "unauthorized",
  "server_misconfigured",
  "invalid_request",
  "unsupported_media_type",
  "unsupported_language",
  "empty_audio",
  "audio_too_large",
  "transcription_failed",
  "evaluation_failed",
  "daily_quota_exceeded",
  "daily_audio_quota_exceeded",
  "monthly_budget_exceeded",
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

// Returned with HTTP 429 when a quota or the monthly cap blocks a call (NF-02, NF-03).
export const QuotaRefusal = z.object({
  error: z.enum(["daily_quota_exceeded", "daily_audio_quota_exceeded", "monthly_budget_exceeded"]),
  /** Europe/Paris date (YYYY-MM-DD) on which the limit resets. */
  resetsOn: z.string(),
});
export type QuotaRefusal = z.infer<typeof QuotaRefusal>;

// POST /evaluate. One request shape per exercise type.
export const EvaluateRequest = z.discriminatedUnion("exerciseType", [
  FlashDrillEvaluateRequest.refine(
    (r) => r.imposedTechniqueId === null || r.techniques.some((t) => t.id === r.imposedTechniqueId),
    { path: ["imposedTechniqueId"], error: "The imposed technique must be in techniques" },
  ).refine((r) => r.imposedTechniqueId === null || r.imposedFigure === undefined, {
    path: ["imposedFigure"],
    error: "A drill imposes a technique or a figure, not both",
  }),
  ProductionEvaluateRequest,
  StructurationEvaluateRequest,
]);
export type EvaluateRequest = z.infer<typeof EvaluateRequest>;

// Server-sent events of POST /evaluate.
export const EvaluateDelta = z.object({ text: z.string() });
/** Sent when the first output failed validation and the evaluation starts over (prompts.md rule 2). */
export const EvaluateRetry = z.object({ reason: z.literal("invalid_output") });
export const EvaluateDone = z.object({
  /** The validated evaluation; the deltas before it are only a preview. */
  evaluation: z.discriminatedUnion("rubricVersion", [
    RepartieEvaluation,
    ProductionEvaluation,
    StructurationEvaluation,
  ]),
  promptVersion: z.string(),
  rubricVersion: z.string(),
  model: z.string(),
});
export type EvaluateDone = z.infer<typeof EvaluateDone>;

// GET /budget.
export const Budget = z.object({
  month: z.string(),
  spentUsd: z.number(),
  capUsd: z.number(),
  day: z.string(),
  claudeCalls: z.number().int(),
  claudeCallsLimit: z.number().int(),
  audioMinutes: z.number(),
  audioMinutesLimit: z.number(),
});
export type Budget = z.infer<typeof Budget>;

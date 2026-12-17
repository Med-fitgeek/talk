import { z } from "zod";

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

// POST /evaluate. Until T1.4 only the plumbing prompt "smoke" exists; T1.4 switches this to
// ExerciseType (storage.ts) so that each exercise type selects its evaluation prompt.
export const EVALUATE_TARGETS = ["smoke"] as const;
export const EvaluateTarget = z.enum(EVALUATE_TARGETS);
export type EvaluateTarget = z.infer<typeof EvaluateTarget>;
export const EvaluateRequest = z.object({
  exerciseType: EvaluateTarget,
  instruction: z.string().min(1).max(2000),
  answer: z.string().min(1).max(4000),
});
export type EvaluateRequest = z.infer<typeof EvaluateRequest>;

// Server-sent events of POST /evaluate.
export const EvaluateDelta = z.object({ text: z.string() });
export const EvaluateDone = z.object({
  stopReason: z.string().nullable(),
  promptVersion: z.string(),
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

/**
 * ADR 0014: the day the chrono stopped counting the reading of the situation. Earlier measures
 * include it, and the Rapidité and delay curves say so.
 */
export const CHRONO_CHANGE_DAY = "2026-12-23";

export interface RapiditeInput {
  /** Whether there is an answer at all. */
  answered: boolean;
  latencyMs: number | null;
  timeLimitSeconds: number;
}

/**
 * Rubric repartie-v1, criterion 2 "Rapidité": measured by the app, never graded by Claude.
 * The rubric's "voluntary silence" case of the silence-assumé technique cannot be measured yet.
 */
export function rapiditeScore({
  answered,
  latencyMs,
  timeLimitSeconds,
}: RapiditeInput): number | null {
  if (!answered) return 0;
  if (latencyMs === null) return null;
  const share = latencyMs / (timeLimitSeconds * 1000);
  if (share < 0.25) return 3;
  if (share <= 0.6) return 2;
  return 1;
}

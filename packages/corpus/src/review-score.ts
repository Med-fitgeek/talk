// TC.3: how well the review-content reviewer finds known errors (specs/docs/content-validation.md,
// section 5). The reviewer runs as a Claude Code subagent; this only scores its report.

export type Verdict = "accept" | "fix" | "escalate";

/** Verdicts from the report's summary table rows: `| <item id> | <verdict> |`. */
export function parseVerdicts(report: string): Map<string, Verdict> {
  const verdicts = new Map<string, Verdict>();
  const row = /^\|\s*`?([a-z]+\.[a-z0-9-]+)`?\s*\|\s*\**(accept|fix|escalate)\**\s*\|/;
  for (const line of report.split("\n")) {
    const match = row.exec(line.trim());
    if (match?.[1] && match[2]) verdicts.set(match[1], match[2] as Verdict);
  }
  return verdicts;
}

/** One case of the reviewer test set (packages/corpus/review-test/answer-key.json). */
export interface KeyEntry {
  id: string;
  /** "reject": an error was introduced; "accept": an unchanged copy of a validated item. */
  expected: "accept" | "reject";
  errorType: string | null;
}

export interface ReviewScore {
  detected: number;
  trapped: number;
  detectionRate: number;
  falseRefusalRate: number;
  /** Trapped items the reviewer accepted. */
  misses: { id: string; errorType: string | null }[];
  /** Correct items the reviewer sent back (fix) or escalated. */
  falseRefusals: string[];
  /** Cases with no verdict in the report. */
  missing: string[];
  byErrorType: Record<string, { detected: number; total: number }>;
  pass: boolean;
}

/** Section 5 thresholds. */
export const MIN_DETECTION = 0.9;
export const MAX_FALSE_REFUSALS = 0.1;

export function scoreReview(key: readonly KeyEntry[], verdicts: Map<string, Verdict>): ReviewScore {
  const missing = key.filter((k) => !verdicts.has(k.id)).map((k) => k.id);
  const refused = (id: string) => {
    const verdict = verdicts.get(id);
    return verdict === "fix" || verdict === "escalate";
  };
  const trappedCases = key.filter((k) => k.expected === "reject");
  const correctCases = key.filter((k) => k.expected === "accept");
  const misses = trappedCases
    .filter((k) => !refused(k.id))
    .map(({ id, errorType }) => ({ id, errorType }));
  const falseRefusals = correctCases.filter((k) => refused(k.id)).map((k) => k.id);

  const byErrorType: ReviewScore["byErrorType"] = {};
  for (const k of trappedCases) {
    const type = k.errorType ?? "unknown";
    const entry = (byErrorType[type] ??= { detected: 0, total: 0 });
    entry.total += 1;
    if (refused(k.id)) entry.detected += 1;
  }

  const detected = trappedCases.length - misses.length;
  const detectionRate = trappedCases.length === 0 ? 1 : detected / trappedCases.length;
  const falseRefusalRate =
    correctCases.length === 0 ? 0 : falseRefusals.length / correctCases.length;
  return {
    detected,
    trapped: trappedCases.length,
    detectionRate,
    falseRefusalRate,
    misses,
    falseRefusals,
    missing,
    byErrorType,
    pass:
      missing.length === 0 &&
      detectionRate >= MIN_DETECTION &&
      falseRefusalRate <= MAX_FALSE_REFUSALS,
  };
}

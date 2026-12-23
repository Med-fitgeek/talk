// F-62: what the export of the disputed evaluations holds.
import type { Attempt, DisputedCase, DisputeExport } from "@talk/shared";

/** The marked attempts that have an evaluation, newest last. Nothing identifies the learner. */
export function disputeExport(attempts: readonly Attempt[], now: Date): DisputeExport {
  const cases = attempts
    .filter((a) => a.disputed && a.evaluation !== null)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .map((a): DisputedCase => {
      const { exerciseType, itemIds, prompt, answerMode, answerText, metrics } = a;
      const { evaluation, selfEvaluation, promptVersion, rubricVersion, model } = a;
      const found: DisputedCase = {
        exerciseType,
        itemIds,
        prompt,
        answerMode,
        answerText,
        metrics,
        evaluation,
        selfEvaluation,
        promptVersion,
        rubricVersion,
        model,
      };
      if (!a.joute) return found;
      const { id, turn, turns } = a.joute;
      const exchanges = attempts
        .filter((other) => other.joute?.id === id)
        .sort((x, y) => (x.joute?.turn ?? 0) - (y.joute?.turn ?? 0))
        .map((other) => ({ line: other.prompt.situation, answer: other.answerText }));
      return { ...found, joute: { turn, turns, exchanges } };
    });
  return { kind: "talk-disputes", formatVersion: 1, exportedAt: now.toISOString(), cases };
}

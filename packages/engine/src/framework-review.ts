// T3.1, F-30: framework review card, graded on the device ("PREP au MVP" in
// specs/docs/modules/02-structuration.md).
import type { CorpusEntry } from "@talk/shared";

import { comparable } from "./comparable.ts";
import type { ReviewGrade } from "./review.ts";

type Framework = Extract<CorpusEntry, { kind: "framework" }>;

/** Card type of a framework in ReviewState. */
export const FRAMEWORK_STEPS = "framework-steps";

/** Right when every step label is typed, in order; compared like a typed word. */
export function gradeTypedSteps(framework: Framework, answers: readonly string[]): ReviewGrade {
  const right =
    answers.length === framework.steps.length &&
    framework.steps.every((step, i) => comparable(answers[i] ?? "") === comparable(step.label));
  return right ? "good" : "again";
}

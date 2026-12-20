import type { z } from "zod";

export interface BuiltPrompt<Output = unknown> {
  /** Versioned id recorded with each attempt (prompts.md rule 1). */
  id: string;
  rubricVersion: string;
  /** Stable part: role, rules, rubric, anchors. Cached (prompts.md rule 8). */
  system: string;
  /** Per-call part: corpus, exercise, measures, learner answer. */
  user: string;
  maxTokens: number;
  effort: "low" | "medium" | "high";
  /** Structured output (prompts.md rule 2), also used to validate the reply. */
  outputSchema: z.ZodType<Output>;
  /** Fixes harmless deviations, such as a criterion that was not asked for, before the checks. */
  normalize: (output: Output) => Output;
  /** Checks the schema cannot express; returns the problems found. */
  check: (output: Output) => string[];
}

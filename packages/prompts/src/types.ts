import type { z } from "zod";

/** What one call to the model needs. Without a schema the answer is plain text. */
export interface PromptCall {
  id: string;
  system: string;
  user: string;
  maxTokens: number;
  effort: "low" | "medium" | "high";
  outputSchema?: z.ZodType;
}

/** A call whose answer is structured and checked (prompts.md rule 2). */
export interface CheckedPrompt<Output = unknown> extends PromptCall {
  /** Structured output (prompts.md rule 2), also used to validate the reply. */
  outputSchema: z.ZodType<Output>;
  /** Fixes harmless deviations, such as a criterion that was not asked for, before the checks. */
  normalize: (output: Output) => Output;
  /** Checks the schema cannot express; returns the problems found. */
  check: (output: Output) => string[];
}

export interface BuiltPrompt<Output = unknown> extends CheckedPrompt<Output> {
  /** Versioned id recorded with each attempt (prompts.md rule 1). */
  id: string;
  rubricVersion: string;
  /** Stable part: role, rules, rubric, anchors. Cached (prompts.md rule 8). */
  system: string;
  /** Per-call part: corpus, exercise, measures, learner answer. */
  user: string;
}

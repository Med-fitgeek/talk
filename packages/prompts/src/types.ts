export interface BuiltPrompt {
  /** Versioned id recorded with each attempt (prompts.md rule 1). */
  id: string;
  system: string;
  user: string;
  maxTokens: number;
}

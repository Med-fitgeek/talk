// USD per million tokens. Source: Anthropic pricing as of 2026-12-17 (specs/docs/research/couts-claude-2026-12.md).
// A model missing here cannot be priced, so the API refuses to call it (fail closed on NF-02).
interface ModelPrice {
  input: number;
  output: number;
  cacheRead: number;
  /** 5-minute cache write, 1.25x input. */
  cacheWrite: number;
}

const PRICES: Record<string, ModelPrice> = {
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-sonnet-5": { input: 2, output: 10, cacheRead: 0.2, cacheWrite: 2.5 },
  // Prompts up to 100,000 tokens; above that Haiku 5.5 costs 5x and needs its own row.
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

export interface TokenUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
}

export function isPriced(model: string): boolean {
  return model in PRICES;
}

/** Cost in micro-dollars (1e-6 USD), rounded up so the cap errs on the safe side. */
export function costMicroUsd(usages: TokenUsage[]): number {
  let total = 0;
  for (const usage of usages) {
    const price = PRICES[usage.model];
    if (!price) throw new Error(`No price for model ${usage.model}`);
    // USD per million tokens equals micro-dollars per token.
    total +=
      usage.inputTokens * price.input +
      usage.outputTokens * price.output +
      usage.cacheReadTokens * price.cacheRead +
      usage.cacheWriteTokens * price.cacheWrite;
  }
  return Math.ceil(total);
}

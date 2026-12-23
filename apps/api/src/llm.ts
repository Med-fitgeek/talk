import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { PromptCall } from "@talk/prompts";

import type { TokenUsage } from "./pricing.ts";

export type LlmEvent =
  | { type: "text"; text: string }
  | { type: "done"; stopReason: string | null; model: string; usage: TokenUsage[] };

// Replaceable provider (architecture: "Interfaces remplaçables").
export interface LlmClient {
  stream(
    prompt: PromptCall,
    options: { model: string; fallbackModel: string },
  ): AsyncIterable<LlmEvent>;
}

const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export function anthropicLlmClient(apiKey: string): LlmClient {
  const client = new Anthropic({ apiKey });
  return {
    async *stream(prompt, { model, fallbackModel }) {
      const stream = client.beta.messages.stream({
        model,
        max_tokens: prompt.maxTokens,
        // Instructions first and cached (prompts.md rule 8).
        system: [{ type: "text", text: prompt.system, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: prompt.user }],
        output_config: {
          effort: prompt.effort,
          ...(prompt.outputSchema && { format: betaZodOutputFormat(prompt.outputSchema) }),
        },
        // If the model declines, the API retries on a fallback with the same prices.
        // A model given as its own fallback has none.
        ...(fallbackModel !== model && {
          betas: [FALLBACK_BETA],
          fallbacks: [{ model: fallbackModel }],
        }),
      });
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          yield { type: "text", text: event.delta.text };
        }
      }
      const message = await stream.finalMessage();
      yield {
        type: "done",
        stopReason: message.stop_reason,
        model: message.model,
        usage: usageOf(message, model),
      };
    },
  };
}

// With a fallback, usage.iterations lists each model that ran; bill each at its own price.
function usageOf(message: Anthropic.Beta.Messages.BetaMessage, requestModel: string): TokenUsage[] {
  const { usage } = message;
  const iterations = (usage.iterations ?? []).filter(
    (entry) => entry.type === "message" || entry.type === "fallback_message",
  );
  if (iterations.length > 0) {
    return iterations.map((entry) => ({
      model: ("model" in entry ? entry.model : null) ?? requestModel,
      inputTokens: entry.input_tokens,
      outputTokens: entry.output_tokens,
      cacheReadTokens: entry.cache_read_input_tokens,
      cacheWriteTokens: entry.cache_creation_input_tokens,
    }));
  }
  return [
    {
      model: message.model,
      inputTokens: usage.input_tokens,
      outputTokens: usage.output_tokens,
      cacheReadTokens: usage.cache_read_input_tokens ?? 0,
      cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
    },
  ];
}

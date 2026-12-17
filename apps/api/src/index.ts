import { createApp } from "./app.ts";
import { anthropicLlmClient } from "./llm.ts";
import { workersAiSpeechToText } from "./speech-to-text.ts";
import type { UsageGate } from "./usage/ledger.ts";

export { UsageLedger } from "./usage/durable-object.ts";

export default createApp({
  speechToText: (env) => workersAiSpeechToText(env.AI),
  llm: (env) => anthropicLlmClient(env.ANTHROPIC_API_KEY ?? ""),
  // A single global ledger: one user, one budget.
  usage: (env) => env.USAGE.get(env.USAGE.idFromName("global")) as unknown as UsageGate,
});

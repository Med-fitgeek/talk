import { createApp } from "./app.ts";
import { anthropicLlmClient } from "./llm.ts";
import type { ReminderGate } from "./push/reminder.ts";
import { workersAiSpeechToText } from "./speech-to-text.ts";
import type { UsageGate } from "./usage/ledger.ts";

export { ReminderScheduler } from "./push/reminder-object.ts";
export { UsageLedger } from "./usage/durable-object.ts";

export default createApp({
  speechToText: (env) => workersAiSpeechToText(env.AI),
  llm: (env) => anthropicLlmClient(env.ANTHROPIC_API_KEY ?? ""),
  // A single global ledger: one user, one budget.
  usage: (env) => env.USAGE.get(env.USAGE.idFromName("global")) as unknown as UsageGate,
  // One reminder per device, named by a hash of its push endpoint (not stored in clear in the id).
  reminders: async (env, endpoint) => {
    const name = await sha256Hex(endpoint);
    return env.REMINDERS.get(env.REMINDERS.idFromName(name)) as unknown as ReminderGate;
  },
});

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

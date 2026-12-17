import { DurableObject } from "cloudflare:workers";

import type { Bindings } from "../app.ts";
import { Ledger, limitsFromEnv, type UsageGate } from "./ledger.ts";

// One global instance holds every counter. A Durable Object runs one request at a time and
// storage calls do not let another request in between, so reads and writes cannot race.
export class UsageLedger extends DurableObject<Bindings> implements UsageGate {
  private readonly ledger: Ledger;

  constructor(ctx: DurableObjectState, env: Bindings) {
    super(ctx, env);
    this.ledger = new Ledger(
      {
        get: (key) => ctx.storage.get<number>(key),
        put: (key, value) => ctx.storage.put(key, value),
      },
      limitsFromEnv(env),
    );
  }

  reserveClaudeCall() {
    return this.ledger.reserveClaudeCall();
  }
  recordClaudeCost(microUsd: number) {
    return this.ledger.recordClaudeCost(microUsd);
  }
  reserveTranscription() {
    return this.ledger.reserveTranscription();
  }
  recordTranscription(audioMs: number) {
    return this.ledger.recordTranscription(audioMs);
  }
  budget() {
    return this.ledger.budget();
  }
}

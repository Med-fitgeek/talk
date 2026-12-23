// The exercises of a test as stored attempts, and back into evaluation requests.
import type { FlashDrill as Drill } from "@talk/engine";
import {
  ASSESSMENT_CONSTRAINT,
  type Attempt,
  type CorpusEntry,
  type NewAttempt,
} from "@talk/shared";

import type { ApiClient } from "../../api/client.ts";
import { evaluateStored } from "../feedback/stored-evaluation.ts";
import { techniqueCatalogue } from "../reviews/review-states.ts";

export type Scenario = Extract<CorpusEntry, { kind: "scenario" }>;
export type Topic = Extract<CorpusEntry, { kind: "topic" }>;
export type Framework = Extract<CorpusEntry, { kind: "framework" }>;

/** A drill of a test: 20 s, no imposed technique (ADR 0012). */
export function testDrill(corpus: readonly CorpusEntry[], scenario: Scenario): Drill {
  return {
    scenario,
    timeLimitSeconds: 20,
    // The first level's cards in every test, so that the model answers stay comparable.
    techniques: techniqueCatalogue(corpus, 1, new Set()),
    imposedTechniqueId: null,
    imposedFramework: null,
  };
}

/** Talks of a test are structured with PREP (ADR 0012). */
export function testFramework(corpus: readonly CorpusEntry[]): Framework | null {
  return corpus.find((e): e is Framework => e.id === "framework.prep") ?? null;
}

/** An attempt of a test: attached to its session and marked as such. */
export function inTest(attempt: NewAttempt, sessionId: string | null): NewAttempt {
  const { prompt } = attempt;
  return {
    ...attempt,
    sessionId,
    prompt: { ...prompt, constraints: [...prompt.constraints, ASSESSMENT_CONSTRAINT] },
  };
}

/** Evaluates a stored attempt of a test and returns what to add to it. */
export function evaluateAttempt(
  corpus: readonly CorpusEntry[],
  attempt: Attempt,
  client: Pick<ApiClient, "evaluate">,
) {
  return evaluateStored(corpus, attempt, techniqueCatalogue(corpus, 1, new Set()), client);
}

// The exercises of a test as stored attempts, and back into evaluation requests.
import type { FlashDrill as Drill } from "@talk/engine";
import {
  ASSESSMENT_CONSTRAINT,
  type Attempt,
  type CorpusEntry,
  type NewAttempt,
} from "@talk/shared";

import type { ApiClient } from "../../api/client.ts";
import { evaluateRequest as drillRequest } from "../feedback/Feedback.tsx";
import { techniqueCatalogue } from "../reviews/review-states.ts";
import { evaluateRequest as talkRequest } from "../speaking/TalkFeedback.tsx";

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
export async function evaluateAttempt(
  corpus: readonly CorpusEntry[],
  attempt: Attempt,
  client: Pick<ApiClient, "evaluate">,
) {
  const { answerMode, answerText, transcript, metrics } = attempt;
  const item = corpus.find((e) => e.id === attempt.itemIds[0]);
  const framework = testFramework(corpus);
  let request;
  if (item?.kind === "scenario") {
    request = drillRequest(testDrill(corpus, item), {
      answerMode,
      answerText,
      transcript,
      metrics,
    });
  } else if (item?.kind === "topic" && framework) {
    const { durationMs = 0, targetMs = 60_000, cutAtLimit = false } = metrics;
    request = talkRequest(
      { framework, topic: item },
      {
        answerMode,
        answerText,
        transcript,
        metrics: { ...metrics, durationMs, targetMs, cutAtLimit },
      },
    );
  } else {
    throw new Error(`No test item behind attempt ${attempt.id}`);
  }
  const { evaluation, promptVersion, rubricVersion, model } = await client.evaluate(request);
  if (evaluation.rubricVersion !== request.rubricVersion) throw new Error("Unexpected rubric");
  return { evaluation, promptVersion, rubricVersion, model };
}

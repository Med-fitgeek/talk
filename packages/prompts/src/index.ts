import type { EvaluateRequest, RepartieEvaluation } from "@talk/shared";

import { buildRepartieEvaluatePrompt } from "./repartie-evaluate/prompt.ts";
import type { BuiltPrompt } from "./types.ts";

export type { BuiltPrompt } from "./types.ts";
export { ANCHORS, type Anchor } from "./repartie-evaluate/anchors.ts";
export { REPARTIE_EVALUATE_ID, buildRepartieEvaluatePrompt } from "./repartie-evaluate/prompt.ts";
export { RUBRIC, RUBRIC_VERSION } from "./repartie-evaluate/rubric.ts";

/** The evaluation prompt for a request; one per exercise type. */
export function buildEvaluatePrompt(request: EvaluateRequest): BuiltPrompt<RepartieEvaluation> {
  return buildRepartieEvaluatePrompt(request);
}

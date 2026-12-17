import type { EvaluateRequest, EvaluateTarget } from "@talk/shared";

import { buildSmokePrompt } from "./smoke/prompt.ts";
import type { BuiltPrompt } from "./types.ts";

export type { BuiltPrompt } from "./types.ts";

const EVALUATE_PROMPTS: Record<EvaluateTarget, (request: EvaluateRequest) => BuiltPrompt> = {
  smoke: buildSmokePrompt,
};

export function buildEvaluatePrompt(request: EvaluateRequest): BuiltPrompt {
  return EVALUATE_PROMPTS[request.exerciseType](request);
}

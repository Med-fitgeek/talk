import type {
  EvaluateRequest,
  ProductionEvaluation,
  RepartieEvaluation,
  StructurationEvaluation,
} from "@talk/shared";

import { buildProductionEvaluatePrompt } from "./production-evaluate/prompt.ts";
import { buildRepartieEvaluatePrompt } from "./repartie-evaluate/prompt.ts";
import { buildStructurationEvaluatePrompt } from "./structuration-evaluate/prompt.ts";
import type { BuiltPrompt } from "./types.ts";

export type { BuiltPrompt, CheckedPrompt, PromptCall } from "./types.ts";
export { ANONYMIZE_ID, buildAnonymizePrompt } from "./anonymize/prompt.ts";
export { NOTEBOOK_VARIANTS_ID, buildNotebookVariantsPrompt } from "./notebook-variants/prompt.ts";
export { JOUTE_ANCHORS, type JouteAnchor } from "./joute/anchors.ts";
export {
  JOUTE_ID,
  buildJouteDebriefPrompt,
  buildJouteReplyPrompt,
  isDebriefDue,
  jouteCalibration,
  replyOf,
} from "./joute/prompt.ts";
export { ANCHORS, type Anchor } from "./repartie-evaluate/anchors.ts";
export { REPARTIE_EVALUATE_ID, buildRepartieEvaluatePrompt } from "./repartie-evaluate/prompt.ts";
export { RUBRIC, RUBRIC_VERSION } from "./repartie-evaluate/rubric.ts";

export { PRODUCTION_ANCHORS, type ProductionAnchor } from "./production-evaluate/anchors.ts";
export {
  PRODUCTION_EVALUATE_ID,
  buildProductionEvaluatePrompt,
} from "./production-evaluate/prompt.ts";
export { PRODUCTION_RUBRIC, PRODUCTION_RUBRIC_VERSION } from "./production-evaluate/rubric.ts";

export {
  STRUCTURATION_ANCHORS,
  type StructurationAnchor,
  type StructurationGrades,
} from "./structuration-evaluate/anchors.ts";
export {
  STRUCTURATION_EVALUATE_ID,
  buildStructurationEvaluatePrompt,
} from "./structuration-evaluate/prompt.ts";
export {
  STRUCTURATION_RUBRIC,
  STRUCTURATION_RUBRIC_VERSION,
} from "./structuration-evaluate/rubric.ts";

/** The evaluation prompt for a request; one per exercise type. */
export function buildEvaluatePrompt(
  request: EvaluateRequest,
):
  | BuiltPrompt<RepartieEvaluation>
  | BuiltPrompt<ProductionEvaluation>
  | BuiltPrompt<StructurationEvaluation> {
  switch (request.exerciseType) {
    case "production":
      return buildProductionEvaluatePrompt(request);
    case "speaking":
      return buildStructurationEvaluatePrompt(request);
    default:
      return buildRepartieEvaluatePrompt(request);
  }
}

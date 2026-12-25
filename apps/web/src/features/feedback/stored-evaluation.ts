// Evaluates an attempt as it is stored: at the end of a test (ADR 0012), and from the history for
// an answer given offline (ADR 0013).
import {
  FRAMEWORK_STEPS,
  TECHNIQUE_CARD_TYPE,
  isValidFrameworkProduction,
  isValidProduction,
  isValidTechniqueProduction,
  nameCardType,
  storedScenario,
} from "@talk/engine";
import {
  type Attempt,
  type CorpusEntry,
  type EvaluateRequest,
  ProductionEvaluation,
  productionItemCard,
  ProductionRegister,
  RepartieEvaluation,
  StructurationEvaluation,
} from "@talk/shared";

import type { ApiClient } from "../../api/client.ts";
import { evaluateRequest as productionRequest } from "../production/ProductionFeedback.tsx";
import { talkGrades } from "../speaking/grades.ts";
import { evaluateRequest as talkRequest } from "../speaking/TalkFeedback.tsx";
import { evaluateRequest as drillRequest } from "./Feedback.tsx";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;

const constraint = (attempt: Attempt, name: string) =>
  attempt.prompt.constraints.find((c) => c.startsWith(`${name}:`))?.slice(name.length + 1);

/** The measures of a timed talk, with the defaults of the attempts that have none. */
function talkMetrics({ metrics }: Attempt) {
  const { durationMs = 0, targetMs = 60_000, cutAtLimit = false } = metrics;
  return { ...metrics, durationMs, targetMs, cutAtLimit };
}

/** `techniques` are those the model answers of a drill may use. */
function requestOf(
  corpus: readonly CorpusEntry[],
  attempt: Attempt,
  techniques: readonly Technique[],
): EvaluateRequest {
  const { answerMode, answerText, transcript, metrics } = attempt;
  const [first, second] = attempt.itemIds.map((id) => corpus.find((e) => e.id === id));
  // A drill of the notebook carries its own situation: its entry may be gone (F-23).
  const scenario = first?.kind === "scenario" ? first : storedScenario(attempt);
  if (attempt.exerciseType === "flash-drill" && scenario) {
    const imposed = second?.kind === "technique" ? second : null;
    const figure = second?.kind === "figure" ? productionItemCard(second) : null;
    const limit = constraint(attempt, "timeLimitSeconds");
    return drillRequest(
      {
        scenario,
        timeLimitSeconds: limit === "none" ? null : Number(limit ?? 20),
        ...(figure?.kind === "figure" ? { imposedFigure: figure } : {}),
        techniques:
          imposed && !techniques.some((t) => t.id === imposed.id)
            ? [...techniques, imposed]
            : [...techniques],
        imposedTechniqueId: imposed?.id ?? null,
        imposedFramework: null,
      },
      { answerMode, answerText, transcript, metrics },
    );
  }
  if (attempt.exerciseType === "speaking" && first?.kind === "topic") {
    if (second?.kind === "framework") {
      return talkRequest(
        { framework: second, topic: first },
        { answerMode, answerText, transcript, metrics: talkMetrics(attempt) },
      );
    }
  }
  if (attempt.exerciseType === "production") {
    const register = ProductionRegister.safeParse(constraint(attempt, "register"));
    if ((first?.kind === "word" || first?.kind === "figure") && register.success) {
      return productionRequest(first, register.data, {
        answerMode,
        answerText,
        transcript,
        wordsPerMinute: metrics.wordsPerMinute,
      });
    }
  }
  throw new Error(`No corpus item behind attempt ${attempt.id}`);
}

/** Asks for the evaluation and returns what to add to the attempt. */
export async function evaluateStored(
  corpus: readonly CorpusEntry[],
  attempt: Attempt,
  techniques: readonly Technique[],
  client: Pick<ApiClient, "evaluate">,
) {
  const request = requestOf(corpus, attempt, techniques);
  const { evaluation, promptVersion, rubricVersion, model } = await client.evaluate(request);
  if (evaluation.rubricVersion !== request.rubricVersion) throw new Error("Unexpected rubric");
  return { evaluation, promptVersion, rubricVersion, model };
}

/** The card an evaluated answer counts for, as it would have at once (ADR 0010); null if none. */
export function productionOf(
  attempt: Attempt,
): { itemId: string; cardType: string; valid: boolean } | null {
  const [first, second] = attempt.itemIds;
  switch (attempt.exerciseType) {
    // A turn imposes no technique, so it counts for no card (ADR 0013).
    case "joute":
      return null;
    case "flash-drill": {
      const evaluation = RepartieEvaluation.safeParse(attempt.evaluation).data;
      if (!evaluation || second === undefined) return null;
      const { pertinence, technique } = evaluation.criteria;
      const valid = isValidTechniqueProduction({
        pertinence: pertinence.score,
        ...(technique ? { technique: technique.score } : {}),
      });
      return { itemId: second, cardType: TECHNIQUE_CARD_TYPE, valid };
    }
    case "speaking": {
      const evaluation = StructurationEvaluation.safeParse(attempt.evaluation).data;
      if (!evaluation || second === undefined) return null;
      const grades = talkGrades(evaluation, {
        answerMode: attempt.answerMode,
        metrics: talkMetrics(attempt),
      });
      return {
        itemId: second,
        cardType: FRAMEWORK_STEPS,
        valid: isValidFrameworkProduction(grades),
      };
    }
    case "production": {
      const evaluation = ProductionEvaluation.safeParse(attempt.evaluation).data;
      if (!evaluation || first === undefined) return null;
      const { exactitude, naturel, registre } = evaluation.criteria;
      const valid = isValidProduction({
        exactitude: exactitude.score,
        naturel: naturel.score,
        registre: registre.score,
      });
      const kind = first.startsWith("word.") ? "word" : "figure";
      return { itemId: first, cardType: nameCardType(kind), valid };
    }
  }
}

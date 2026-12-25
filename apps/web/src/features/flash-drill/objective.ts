import type { FlashDrill } from "@talk/engine";

import { messages } from "../../i18n/index.ts";

const t = messages.flashDrill;

/**
 * Pedagogy rule 1: the drill names its objective, with the imposed technique if any. A technique
 * built on a framework asks explicitly for a short answer along its steps (F-32).
 */
export function objective(
  drill: Pick<
    FlashDrill,
    "techniques" | "imposedTechniqueId" | "imposedFramework" | "imposedFigure"
  > & { timeLimitSeconds: number | null },
): string {
  const imposed = drill.techniques.find((x) => x.id === drill.imposedTechniqueId);
  // Without a chrono, only a technique's path asks for a reply (ADR 0022).
  if (drill.timeLimitSeconds === null) {
    return t.objectiveWithTechniqueUntimed(imposed?.name ?? "");
  }
  if (drill.imposedFigure) {
    return t.objectiveWithFigure(drill.imposedFigure.name, drill.timeLimitSeconds);
  }
  const framework = drill.imposedFramework;
  if (framework) {
    const steps = framework.steps.map((step) => step.label).join(", ");
    return t.objectiveShortFramework(framework.name, steps, drill.timeLimitSeconds);
  }
  return imposed
    ? t.objectiveWithTechnique(imposed.name, drill.timeLimitSeconds)
    : t.objective(drill.timeLimitSeconds);
}

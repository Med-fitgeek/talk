import type { FlashDrill } from "@talk/engine";

import { messages } from "../../i18n/index.ts";

const t = messages.flashDrill;

/** Pedagogy rule 1: the drill names its objective, with the imposed technique if any. */
export function objective(drill: FlashDrill): string {
  const imposed = drill.techniques.find((x) => x.id === drill.imposedTechniqueId);
  return imposed
    ? t.objectiveWithTechnique(imposed.name, drill.timeLimitSeconds)
    : t.objective(drill.timeLimitSeconds);
}

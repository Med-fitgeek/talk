import type { PathCategory, PathStep } from "@talk/engine";

import { messages } from "../../i18n/index.ts";

const t = messages.path;

/** A technique or a framework by its name; a level by how much it holds. */
export function stepName(step: PathStep, category: PathCategory): string {
  if (step.kind !== "level") return step.item.name;
  return t.levelName[category === "figures" ? "figures" : "vocabulaire"](step.items.length);
}

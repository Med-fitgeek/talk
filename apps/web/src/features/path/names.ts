import type { PathCategory, PathStep } from "@talk/engine";

import { messages } from "../../i18n/index.ts";

const t = messages.path;

/** How much a level of words or figures holds: "9 figures". */
export function levelCount(step: PathStep, category: PathCategory): string | null {
  if (step.kind !== "level") return null;
  return t.levelName[category === "figures" ? "figures" : "vocabulaire"](step.items.length);
}

/** A technique or a framework by its name; a level by its theme. */
export function stepName(step: PathStep, category: PathCategory): string {
  if (step.kind !== "level") return step.item.name;
  const module = category === "figures" ? "figures" : "vocabulaire";
  return t.themes[module][step.level] ?? t.levelName[module](step.items.length);
}

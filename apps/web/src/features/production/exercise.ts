import type { ProductionItem } from "@talk/engine";
import type { ProductionRegister } from "@talk/shared";

import { messages } from "../../i18n/index.ts";

const t = messages.production;

export const nameOf = (item: ProductionItem) => (item.kind === "word" ? item.form : item.name);

export function productionObjective(item: ProductionItem, register: ProductionRegister): string {
  const objective = item.kind === "word" ? t.objective : t.figureObjective;
  return objective(nameOf(item), t.register[register]);
}

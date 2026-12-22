// T2.4b, F-41: which item to produce freely, and in which register ("Production libre" in
// specs/docs/modules/03-vocabulaire.md).
import type { ProductionRegister, Word } from "@talk/shared";

import { EXAMPLE_TO_FIGURE } from "./figure-review.ts";
import { type ReviewState, parisDayOf } from "./review.ts";
import type { ReviewItem } from "./review-session.ts";
import { DEFINITION_TO_WORD } from "./word-review.ts";

export type ProductionItem = Extract<ReviewItem, { kind: "word" | "figure" }>;

/** The card that carries the valid productions of an item, and so its "acquis" status. */
export function nameCardType(kind: ProductionItem["kind"]): string {
  return kind === "word" ? DEFINITION_TO_WORD : EXAMPLE_TO_FIGURE;
}

const ALL_REGISTERS: readonly ProductionRegister[] = ["courant", "soutenu", "professionnel"];

/** The registers that do not clash with the register of a word; a figure has none of its own. */
const REGISTERS_OF_WORD: Record<Word["register"], readonly ProductionRegister[]> = {
  courant: ALL_REGISTERS,
  soutenu: ["soutenu", "professionnel"],
  professionnel: ["courant", "professionnel"],
  familier: ["courant"],
};

export function productionRegisters(item: ProductionItem): readonly ProductionRegister[] {
  return item.kind === "word" ? REGISTERS_OF_WORD[item.register] : ALL_REGISTERS;
}

export interface ProductionPick {
  item: ProductionItem;
  /** The item's name card. */
  state: ReviewState;
}

/**
 * One item already presented and not acquired: recently failed first (latest failure first), then
 * never produced, then the oldest production. An item produced validly today is left out, since a
 * second production the same day does not count (ADR 0010). `exclude` holds what was just done.
 */
export function pickProduction({
  items,
  states,
  now,
  exclude = [],
}: {
  items: readonly ReviewItem[];
  states: readonly ReviewState[];
  now: Date;
  exclude?: readonly string[];
}): ProductionPick | null {
  const today = parisDayOf(now);
  const candidates = items.flatMap((item) => {
    if (item.kind !== "word" && item.kind !== "figure") return [];
    const cards = states.filter((s) => s.itemId === item.id);
    const state = cards.find((s) => s.cardType === nameCardType(item.kind));
    if (!state?.firstReviewedAt || state.status === "acquired") return [];
    if (state.validProductions.some((at) => parisDayOf(at) === today)) return [];
    return [
      {
        item,
        state,
        excluded: exclude.includes(item.id),
        failedAt: Math.max(0, ...cards.map((s) => s.lastFailedAt?.getTime() ?? 0)),
        producedAt: Math.max(0, ...state.validProductions.map((at) => at.getTime())),
        introducedAt: state.firstReviewedAt.getTime(),
      },
    ];
  });
  const [first] = candidates.sort(
    (a, b) =>
      Number(a.excluded) - Number(b.excluded) ||
      b.failedAt - a.failedAt ||
      a.producedAt - b.producedAt ||
      a.introducedAt - b.introducedAt,
  );
  return first ? { item: first.item, state: first.state } : null;
}

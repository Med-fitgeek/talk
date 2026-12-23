import type { JouteExchange, PersonaCard } from "@talk/shared";

import type { Anchor } from "../repartie-evaluate/anchors.ts";

/** A whole joute with the expected grades of each turn. */
export interface JouteAnchor {
  id: string;
  use: Anchor["use"];
  gradedBy?: Anchor["gradedBy"];
  gradedAt?: string;
  persona: PersonaCard;
  exchanges: JouteExchange[];
  /** One entry per turn, in order. */
  grades: Partial<Record<"pertinence" | "ton" | "concision" | "effet", number>>[];
}

export const JOUTE_ANCHORS: JouteAnchor[] = [];

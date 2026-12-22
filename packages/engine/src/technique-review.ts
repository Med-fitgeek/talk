// T2.2, F-22: technique review cards ("Révision de technique" in specs/docs/modules/01-repartie.md):
// recognise the technique used in an example.
import type { CorpusEntry } from "@talk/shared";

import type { ReviewGrade } from "./review.ts";
import { shuffle } from "./shuffle.ts";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;
type Example = Technique["examples"][number];

/** Card type of a technique review in ReviewState. */
export const TECHNIQUE_CARD_TYPE = "example-to-technique";

export interface TechniqueCard {
  techniqueId: string;
  example: Example;
  /** Ids of the techniques offered, the right one among them, in a random order. */
  choices: string[];
}

export function techniqueCard({
  technique,
  catalogue,
  random,
}: {
  technique: Technique;
  catalogue: readonly Technique[];
  random: () => number;
}): TechniqueCard {
  const example = technique.examples[Math.floor(random() * technique.examples.length)];
  if (!example) throw new Error(`${technique.id} has no example`);
  const ids = [...new Set([technique.id, ...catalogue.map((t) => t.id)])];
  return { techniqueId: technique.id, example, choices: shuffle(ids, random) };
}

/** Recognising the technique is a success; the review grade the engine records (ADR 0010). */
export function gradeTechniqueChoice(card: TechniqueCard, chosenId: string): ReviewGrade {
  return chosenId === card.techniqueId ? "good" : "again";
}

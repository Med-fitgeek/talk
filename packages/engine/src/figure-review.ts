// T2.4a, F-40: figure review cards ("Correction des cartes" in
// specs/docs/modules/04-figures-de-style.md). The figure-to-definition card is self-rated.
import type { CorpusEntry } from "@talk/shared";

import { shuffle } from "./shuffle.ts";

type Figure = Extract<CorpusEntry, { kind: "figure" }>;

/** Card types of a figure in ReviewState. */
export const EXAMPLE_TO_FIGURE = "example-to-figure";
export const FIGURE_TO_DEFINITION = "figure-to-definition";

/** Names offered on an example-to-figure card, at most. */
const MAX_CHOICES = 6;

export interface FigureCard {
  figureId: string;
  example: string;
  /** Ids of the figures offered, the right one among them, in a random order. */
  choices: string[];
}

export function figureCard({
  figure,
  catalogue,
  random,
}: {
  figure: Figure;
  catalogue: readonly Figure[];
  random: () => number;
}): FigureCard {
  const examples = [...figure.classicExamples, ...figure.conversationExamples];
  const example = examples[Math.floor(random() * examples.length)];
  if (!example) throw new Error(`${figure.id} has no example`);
  return { figureId: figure.id, example, choices: figureChoices(figure, catalogue, random) };
}

/** The figures offered for an example of `figure`, itself among them, in a random order. */
export function figureChoices(
  figure: Figure,
  catalogue: readonly Figure[],
  random: () => number,
): string[] {
  // Never two right answers: an overlap counts whichever of the two figures declares it.
  const others = catalogue
    .filter(
      (f) =>
        f.id !== figure.id && !figure.overlaps.includes(f.id) && !f.overlaps.includes(figure.id),
    )
    .map((f) => f.id);
  const ids = [figure.id, ...shuffle(others, random).slice(0, MAX_CHOICES - 1)];
  return shuffle(ids, random);
}

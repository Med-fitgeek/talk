import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { figureCard } from "./figure-review.ts";

type Figure = Extract<CorpusEntry, { kind: "figure" }>;

/** Placeholder figures: no figure is validated yet. */
const figure = (slug: string) =>
  ({
    id: `figure.${slug}`,
    kind: "figure",
    classicExamples: [`${slug} classique 1`, `${slug} classique 2`],
    conversationExamples: [`${slug} conversation 1`, `${slug} conversation 2`],
  }) as Figure;

const litote = figure("litote");
const catalogue = [litote, figure("hyperbole"), figure("antithese")];

describe("figureCard (name the figure of an example)", () => {
  test("draws among classic and conversation examples", () => {
    const draw = (random: number) =>
      figureCard({ figure: litote, catalogue, random: () => random }).example;
    expect(draw(0)).toBe("litote classique 1");
    expect(draw(0.99)).toBe("litote conversation 2");
  });

  test("offers every figure of the catalogue, the right one among them", () => {
    const card = figureCard({ figure: litote, catalogue, random: () => 0.3 });
    expect(card.figureId).toBe("figure.litote");
    expect([...card.choices].sort()).toEqual(catalogue.map((f) => f.id).sort());
  });

  test("offers six figures at most, drawn at random, the right one among them", () => {
    const many = [litote, ...Array.from({ length: 9 }, (_, i) => figure(`figure-${String(i)}`))];
    const draw = (random: number) =>
      figureCard({ figure: litote, catalogue: many, random: () => random }).choices;
    for (const random of [0, 0.5, 0.99]) {
      expect(draw(random)).toHaveLength(6);
      expect(new Set(draw(random)).size).toBe(6);
      expect(draw(random)).toContain("figure.litote");
    }
    expect([...draw(0)].sort()).not.toEqual([...draw(0.99)].sort());
  });
});

import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { gradeTechniqueChoice, techniqueCard } from "./technique-review.ts";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;

let nextOrder = 1;
function technique(slug: string, level = 1): Technique {
  return {
    id: `technique.${slug}`,
    kind: "technique",
    module: "repartie",
    level,
    version: 1,
    status: "validated",
    validatedBy: "user",
    validatedAt: "2026-12-17",
    order: nextOrder++,
    sources: [],
    name: slug,
    principle: `Principe de ${slug}`,
    whenToUse: ["Quand"],
    whenToAvoid: ["Jamais"],
    examples: [
      {
        register: "pro-assertif",
        theirLine: `${slug} 1`,
        answer: `Réponse ${slug} 1`,
        comment: "C",
      },
      {
        register: "pro-assertif",
        theirLine: `${slug} 2`,
        answer: `Réponse ${slug} 2`,
        comment: "C",
      },
    ],
    body: "",
  };
}

const reformuler = technique("reformuler");
const catalogue = [reformuler, technique("recadrer"), technique("silence")];

describe("techniqueCard (F-22: recognise the technique used in an example)", () => {
  test("shows one of the technique's examples, drawn at random", () => {
    expect(
      techniqueCard({ technique: reformuler, catalogue, random: () => 0.9 }).example.theirLine,
    ).toBe("reformuler 2");
  });

  test("offers every technique of the catalogue as a choice, in a random order", () => {
    const card = techniqueCard({ technique: reformuler, catalogue, random: () => 0.1 });
    expect([...card.choices].sort()).toEqual(catalogue.map((t) => t.id).sort());
    const other = techniqueCard({ technique: reformuler, catalogue, random: () => 0.7 });
    expect(other.choices).not.toEqual(card.choices);
  });
});

describe("gradeTechniqueChoice", () => {
  test("the right technique is a success, any other a failure", () => {
    const card = techniqueCard({ technique: reformuler, catalogue, random: () => 0 });
    expect(gradeTechniqueChoice(card, "technique.reformuler")).toBe("good");
    expect(gradeTechniqueChoice(card, "technique.recadrer")).toBe("again");
  });
});

import type { CorpusEntry } from "@talk/shared";
import { expect, test } from "vitest";

import { techniqueCatalogue } from "./review-states.ts";

function technique(slug: string, level: number, order: number): CorpusEntry {
  return {
    id: `technique.${slug}`,
    kind: "technique",
    module: "repartie",
    level,
    version: 1,
    status: "validated",
    validatedBy: "user",
    validatedAt: "2026-12-17",
    order,
    sources: [],
    name: slug,
    principle: "P",
    whenToUse: ["Q"],
    whenToAvoid: ["J"],
    examples: [],
    body: "",
  };
}

test("the catalogue follows level, then order, up to the learner's level", () => {
  // The corpus arrives in file order (alphabetical).
  const corpus = [
    technique("conceder-puis-contrer", 1, 4),
    technique("recadrer", 2, 1),
    technique("reformuler", 1, 1),
    technique("silence-assume", 1, 5),
  ];
  expect(techniqueCatalogue(corpus, 1).map((t) => t.id)).toEqual([
    "technique.reformuler",
    "technique.conceder-puis-contrer",
    "technique.silence-assume",
  ]);
  expect(techniqueCatalogue(corpus, 2).map((t) => t.id)).toEqual([
    "technique.reformuler",
    "technique.conceder-puis-contrer",
    "technique.silence-assume",
    "technique.recadrer",
  ]);
});

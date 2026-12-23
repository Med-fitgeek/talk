import type { CorpusEntry } from "@talk/shared";
import { expect, test } from "vitest";

import { framework } from "../catalogue/framework-fixture.ts";
import { reviewCatalogue, techniqueCatalogue } from "./review-states.ts";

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
  expect(techniqueCatalogue(corpus, 1, new Set()).map((t) => t.id)).toEqual([
    "technique.reformuler",
    "technique.conceder-puis-contrer",
    "technique.silence-assume",
  ]);
  expect(techniqueCatalogue(corpus, 2, new Set()).map((t) => t.id)).toEqual([
    "technique.reformuler",
    "technique.conceder-puis-contrer",
    "technique.silence-assume",
    "technique.recadrer",
  ]);
});

test("a technique opened by its framework joins the catalogue below its level (F-32)", () => {
  const express = { ...technique("express", 2, 4), requires: "framework.prep" } as CorpusEntry;
  const ids = (level: number, unlocked: string[]) =>
    techniqueCatalogue([express], level, new Set(unlocked)).map((t) => t.id);
  expect(ids(1, [express.id])).toEqual([express.id]);
  expect(ids(2, [])).toEqual([]);
});

test("the reviews also draw words and figures, up to the level of their module", () => {
  const item = (id: string, level: number, status = "validated") =>
    ({
      id,
      kind: id.split(".")[0],
      module: id.startsWith("word") ? "vocabulaire" : "figures",
      level,
      status,
    }) as CorpusEntry;
  const corpus = [
    item("word.etayer", 1),
    item("word.affirmer", 2),
    item("word.brouillon", 1, "draft"),
    item("figure.litote", 1),
    item("figure.chiasme", 2),
    technique("reformuler", 1, 1),
  ];
  const levels = { repartie: 1, structuration: 1, vocabulaire: 2, figures: 1, aisance: 1 };
  expect(reviewCatalogue(corpus, levels, new Set()).map((i) => i.id)).toEqual([
    "technique.reformuler",
    "figure.litote",
    "word.etayer",
    "word.affirmer",
  ]);
});

test("frameworks follow the structuration level, and a draft one stays out (F-30)", () => {
  const corpus = [
    framework,
    { ...framework, id: "framework.plus-tard", level: 2 },
    { ...framework, id: "framework.brouillon", status: "draft" } as CorpusEntry,
  ];
  const levels = { repartie: 2, structuration: 1, vocabulaire: 2, figures: 2, aisance: 2 };
  expect(reviewCatalogue(corpus, levels, new Set()).map((i) => i.id)).toEqual([
    "framework.trois-temps",
  ]);
});

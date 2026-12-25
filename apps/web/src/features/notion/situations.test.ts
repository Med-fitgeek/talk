import { expect, test } from "vitest";
import corpus from "virtual:corpus";

import { shownExamples, situationOf } from "./situations.ts";

test("every example of the shipped lessons has a hue and an icon of its own", () => {
  const labels = corpus.flatMap((entry) =>
    entry.kind === "lesson" ? entry.examples.map((example) => example.situation) : [],
  );
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) expect(situationOf(label).hue, label).not.toBe("other");
});

const at = (...labels: string[]) => labels.map((situation) => ({ situation }));
const shown = (...labels: string[]) => shownExamples(at(...labels)).map((e) => e.situation);

test("a lesson shows three situations: everyday life first, then work", () => {
  expect(shown("En famille", "Entre amis", "En couple", "Au travail")).toEqual([
    "En famille",
    "Entre amis",
    "Au travail",
  ]);
  expect(shown("Au travail", "En famille", "Entre amis")).toEqual([
    "En famille",
    "Entre amis",
    "Au travail",
  ]);
});

test("without an example at work, the first three", () => {
  expect(shown("En famille", "Entre amis", "En couple", "Chez les voisins")).toEqual([
    "En famille",
    "Entre amis",
    "En couple",
  ]);
});

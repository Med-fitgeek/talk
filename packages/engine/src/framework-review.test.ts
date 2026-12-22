import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { gradeTypedSteps } from "./framework-review.ts";

type Framework = Extract<CorpusEntry, { kind: "framework" }>;

/** Invented steps: only their labels matter to the grade. */
const framework = {
  steps: [{ label: "Départ" }, { label: "Détour" }, { label: "Départ" }],
} as Framework;

describe("gradeTypedSteps (F-30, ADR 0011)", () => {
  test("succeeds when every step is typed in order", () => {
    expect(gradeTypedSteps(framework, ["Départ", "Détour", "Départ"])).toBe("good");
  });

  test("ignores case, accents and outer spaces", () => {
    expect(gradeTypedSteps(framework, [" depart ", "DETOUR", "Depart"])).toBe("good");
  });

  test.each([
    ["out of order", ["Détour", "Départ", "Départ"]],
    ["a step is wrong", ["Départ", "Retour", "Départ"]],
    ["a step is left empty", ["Départ", "", "Départ"]],
    ["a step is missing", ["Départ", "Détour"]],
    ["a step is added", ["Départ", "Détour", "Départ", "Fin"]],
  ])("fails when %s", (_case, answers) => {
    expect(gradeTypedSteps(framework, answers)).toBe("again");
  });
});

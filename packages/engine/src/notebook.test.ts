import type { CorpusEntry, EscalierEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { pickFlashDrill } from "./flash-drill.ts";
import { isNotebookScenarioId, notebookVariants, storedScenario } from "./notebook.ts";

const now = new Date("2026-12-23T10:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 3600 * 1000);

const entry = (id: string, createdAt: Date) =>
  ({
    id,
    createdAt,
    register: "informel",
    variants: [1, 2, 3].map((n) => ({
      id: `carnet.${id}.${String(n)}`,
      context: `Contexte ${String(n)}.`,
      theirLine: `Réplique ${String(n)} ?`,
    })),
  }) as unknown as EscalierEntry;

const corpus = ["a", "b", "c", "d", "e"].map(
  (name) =>
    ({
      kind: "scenario",
      id: `scenario.${name}`,
      module: "repartie",
      level: 1,
      status: "validated",
      suggestedTechniques: [],
    }) as unknown as CorpusEntry,
);

/** The scenario drawn at each of many evenly spread random values. */
function draws(notebook: EscalierEntry[], recent: string[] = []) {
  return Array.from(
    { length: 200 },
    (_, i) =>
      pickFlashDrill({
        corpus,
        level: 1,
        recentScenarioIds: recent,
        notebook,
        now,
        random: () => i / 200,
      })?.scenario.id ?? "",
  );
}
const share = (ids: string[]) => ids.filter(isNotebookScenarioId).length / ids.length;

describe("the notebook in the drills (F-23)", () => {
  test("offers each variant as a scenario of its entry's register", () => {
    expect(notebookVariants([entry("x", now)])[0]).toMatchObject({
      kind: "scenario",
      id: "carnet.x.1",
      register: "informel",
      theirLine: "Réplique 1 ?",
      suggestedTechniques: [],
    });
  });

  test("draws them among the others, much more often the first week", () => {
    // 3 variants of weight 5 against 5 scenarios, then of weight 1.
    expect(share(draws([entry("x", daysAgo(6))]))).toBeCloseTo(15 / 20, 1);
    expect(share(draws([entry("x", daysAgo(8))]))).toBeCloseTo(3 / 8, 1);
    expect(new Set(draws([entry("x", now)])).size).toBe(8);
  });

  test("does not repeat one while others remain", () => {
    const seen = ["carnet.x.1", "carnet.x.2", "carnet.x.3"];
    expect(share(draws([entry("x", now)], seen))).toBe(0);
  });

  test("rebuilds the scenario of a stored drill, even once its entry is deleted", () => {
    expect(
      storedScenario({
        itemIds: ["carnet.x.1"],
        prompt: {
          situation: "Au bureau.\nDevant l'équipe.\nTu dors ?",
          instruction: "",
          constraints: ["register:pro-assertif"],
        },
      }),
    ).toMatchObject({
      context: "Au bureau.\nDevant l'équipe.",
      theirLine: "Tu dors ?",
      register: "pro-assertif",
    });
    expect(storedScenario({ itemIds: ["scenario.a"], prompt: {} as never })).toBeNull();
  });
});

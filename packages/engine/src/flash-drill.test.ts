import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { pickFlashDrill } from "./flash-drill.ts";

function scenario(slug: string, overrides: Partial<CorpusEntry> = {}): CorpusEntry {
  return {
    id: `scenario.${slug}`,
    kind: "scenario",
    module: "repartie",
    level: 1,
    version: 1,
    status: "validated",
    sources: [],
    register: "pro-assertif",
    context: `Contexte ${slug}`,
    theirLine: `Réplique ${slug}`,
    suggestedTechniques: [],
    body: "",
    ...overrides,
  } as CorpusEntry;
}

function technique(slug: string, overrides: Partial<CorpusEntry> = {}): CorpusEntry {
  return {
    id: `technique.${slug}`,
    kind: "technique",
    module: "repartie",
    level: 1,
    version: 1,
    status: "validated",
    sources: [],
    name: slug,
    principle: "Principe",
    whenToUse: ["Quand"],
    whenToAvoid: ["Jamais"],
    examples: [],
    body: "",
    ...overrides,
  } as CorpusEntry;
}

const first = () => 0;

describe("pickFlashDrill", () => {
  test("offers a technique opened by its framework, below its level, with that framework", () => {
    const framework = { id: "framework.prep", kind: "framework", status: "validated" };
    const corpus = [
      scenario("a", { suggestedTechniques: ["technique.express"] }),
      technique("express", { level: 2, requires: "framework.prep" }),
      framework as CorpusEntry,
    ];
    const input = { corpus, level: 1, recentScenarioIds: [], random: first };
    expect(pickFlashDrill(input)?.techniques).toEqual([]);

    const drill = pickFlashDrill({
      ...input,
      unlockedTechniqueIds: new Set(["technique.express"]),
      imposableTechniqueIds: ["technique.express"],
    });
    expect(drill?.imposedTechniqueId).toBe("technique.express");
    expect(drill?.imposedFramework?.id).toBe("framework.prep");
  });

  test("picks a scenario with the random draw", () => {
    const corpus = [scenario("a"), scenario("b"), scenario("c")];
    const drill = pickFlashDrill({ corpus, level: 1, recentScenarioIds: [], random: () => 0.5 });
    expect(drill?.scenario.id).toBe("scenario.b");
  });

  test("only draws validated repartie scenarios at or below the learner's level", () => {
    const corpus = [
      scenario("draft", { status: "draft" }),
      scenario("level-2", { level: 2 }),
      scenario("other-module", { module: "structuration" }),
      technique("reformuler"),
      scenario("ok"),
    ];
    const drill = pickFlashDrill({ corpus, level: 1, recentScenarioIds: [], random: first });
    expect(drill?.scenario.id).toBe("scenario.ok");
  });

  test("skips recently used scenarios while others remain", () => {
    const corpus = [scenario("a"), scenario("b"), scenario("c")];
    const drill = pickFlashDrill({
      corpus,
      level: 1,
      recentScenarioIds: ["scenario.a", "scenario.b"],
      random: first,
    });
    expect(drill?.scenario.id).toBe("scenario.c");
  });

  test("falls back to every scenario when all were used recently", () => {
    const corpus = [scenario("a"), scenario("b")];
    const drill = pickFlashDrill({
      corpus,
      level: 1,
      recentScenarioIds: ["scenario.a", "scenario.b"],
      random: () => 0.99,
    });
    expect(drill?.scenario.id).toBe("scenario.b");
  });

  test("returns null when no scenario is available", () => {
    expect(
      pickFlashDrill({ corpus: [technique("x")], level: 1, recentScenarioIds: [], random: first }),
    ).toBeNull();
  });

  test("the chrono is 20 s at level 1 and 15 s from level 2 (repartie roadmap)", () => {
    const corpus = [scenario("a")];
    const at = (level: number) =>
      pickFlashDrill({ corpus, level, recentScenarioIds: [], random: first })?.timeLimitSeconds;
    expect(at(1)).toBe(20);
    expect(at(2)).toBe(15);
    expect(at(3)).toBe(15);
  });

  test("lists the validated repartie techniques the learner's level gives access to", () => {
    const corpus = [
      scenario("a"),
      technique("reformuler"),
      technique("recadrer", { level: 2 }),
      technique("brouillon", { status: "draft" }),
    ];
    const drill = pickFlashDrill({ corpus, level: 1, recentScenarioIds: [], random: first });
    expect(drill?.techniques.map((t) => t.id)).toEqual(["technique.reformuler"]);
  });

  describe("imposed technique (F-22: a technique becomes imposable once recognized)", () => {
    const withSuggestions = [
      scenario("a", {
        suggestedTechniques: ["technique.reformuler", "technique.recadrer"],
      }),
      technique("reformuler"),
      technique("recadrer"),
      technique("silence-assume"),
    ];
    const pick = (imposableTechniqueIds: string[], draws: number[]) => {
      const queue = [...draws];
      return pickFlashDrill({
        corpus: withSuggestions,
        level: 1,
        recentScenarioIds: [],
        imposableTechniqueIds,
        random: () => queue.shift() ?? 0,
      });
    };

    test("imposes a technique the scenario suggests and the learner can use, half the time", () => {
      // Draws: scenario, impose or not, which technique.
      expect(pick(["technique.recadrer"], [0, 0.2, 0])?.imposedTechniqueId).toBe(
        "technique.recadrer",
      );
      expect(pick(["technique.recadrer"], [0, 0.7, 0])?.imposedTechniqueId).toBeNull();
    });

    test("never imposes a technique the learner has not recognized, or one the scenario does not suggest", () => {
      expect(pick([], [0, 0.2, 0])?.imposedTechniqueId).toBeNull();
      expect(pick(["technique.silence-assume"], [0, 0.2, 0])?.imposedTechniqueId).toBeNull();
    });
  });
});

describe("drill à technique imposée, asked for in free mode (F-51)", () => {
  const corpus = [
    scenario("plain"),
    scenario("suggests", { suggestedTechniques: ["technique.recadrer"] }),
    technique("recadrer"),
  ];
  const input = { corpus, level: 1, recentScenarioIds: [], random: () => 0.99 };

  test("always imposes one, on a scenario that suggests a recognized technique", () => {
    const drill = pickFlashDrill({
      ...input,
      imposableTechniqueIds: ["technique.recadrer"],
      imposeTechnique: true,
    });
    expect(drill?.scenario.id).toBe("scenario.suggests");
    expect(drill?.imposedTechniqueId).toBe("technique.recadrer");
  });

  test("is not available before a technique is recognized", () => {
    expect(pickFlashDrill({ ...input, imposeTechnique: true })).toBeNull();
  });
});

describe("pickFlashDrill and the test versions (ADR 0012)", () => {
  const scenario = (slug: string, form?: number) =>
    ({
      id: `scenario.${slug}`,
      kind: "scenario",
      module: "repartie",
      level: 1,
      status: "validated",
      suggestedTechniques: [],
      ...(form === undefined ? {} : { form }),
    }) as unknown as CorpusEntry;

  test("never offers a scenario reserved for a test", () => {
    const pick = (corpus: CorpusEntry[]) =>
      pickFlashDrill({ corpus, level: 1, recentScenarioIds: [], random: () => 0 })?.scenario.id ??
      null;
    expect(pick([scenario("reserve", 2)])).toBeNull();
    expect(pick([scenario("reserve", 2), scenario("libre")])).toBe("scenario.libre");
  });
});

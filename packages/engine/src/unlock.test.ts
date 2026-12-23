import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import type { ItemStatus, ReviewState } from "./review.ts";
import { isTechniqueAvailable, unlockedTechniqueIds } from "./unlock.ts";

const express = {
  id: "technique.express",
  kind: "technique",
  level: 2,
  requires: "framework.prep",
} as CorpusEntry;
const plain = { id: "technique.plain", kind: "technique", level: 2 } as CorpusEntry;

const state = (itemId: string, cardType: string, status: ItemStatus) =>
  ({ itemId, cardType, status }) as ReviewState;
const prep = (status: ItemStatus) => state("framework.prep", "framework-steps", status);

describe("unlockedTechniqueIds (ADR 0011)", () => {
  test("unlocks a technique once its framework is recognized or acquired", () => {
    const corpus = [express, plain];
    expect(unlockedTechniqueIds(corpus, [])).toEqual(new Set());
    expect(unlockedTechniqueIds(corpus, [prep("learning")])).toEqual(new Set());
    expect(unlockedTechniqueIds(corpus, [prep("recognized")])).toEqual(new Set([express.id]));
    expect(unlockedTechniqueIds(corpus, [prep("acquired")])).toEqual(new Set([express.id]));
  });

  test("keeps a technique already met when the framework lapses", () => {
    const met = state(express.id, "example-to-technique", "learning");
    expect(unlockedTechniqueIds([express], [prep("learning"), met])).toEqual(new Set([express.id]));
  });
});

describe("isTechniqueAvailable", () => {
  test("follows the level, except when the technique requires a framework", () => {
    const none = new Set<string>();
    expect(isTechniqueAvailable(plain as never, 1, none)).toBe(false);
    expect(isTechniqueAvailable(plain as never, 2, none)).toBe(true);
    expect(isTechniqueAvailable(express as never, 1, new Set([express.id]))).toBe(true);
    expect(isTechniqueAvailable(express as never, 3, none)).toBe(false);
  });
});

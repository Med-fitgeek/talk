import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import type { ItemStatus, ReviewState } from "./review.ts";
import { isTechniqueAvailable, unlockedLevels, unlockedTechniqueIds } from "./unlock.ts";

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

describe("unlockedLevels (F-43)", () => {
  const word = (id: string, level: number, status = "validated") =>
    ({ id, kind: "word", module: "vocabulaire", level, status }) as CorpusEntry;
  const figure = (id: string, level: number) =>
    ({ id, kind: "figure", module: "figures", level, status: "validated" }) as CorpusEntry;
  const corpus = [word("word.a", 1), word("word.b", 2), word("word.c", 4), figure("figure.a", 1)];
  const levels = { repartie: 1, structuration: 1, vocabulaire: 1, figures: 1, aisance: 1 };
  const shown = (itemId: string) =>
    ({ itemId, cardType: "any", firstReviewedAt: new Date() }) as ReviewState;
  const unlocked = (states: ReviewState[], from = levels, entries = corpus) =>
    unlockedLevels(entries, states, from);

  test("opens the next level once every item of the open ones was presented", () => {
    expect(unlocked([])).toEqual(levels);
    expect(unlocked([shown("word.a")])).toEqual({ ...levels, vocabulaire: 2 });
  });

  test("a card never answered does not count as presented", () => {
    const unanswered = { ...shown("word.a"), firstReviewedAt: null };
    expect(unlocked([unanswered])).toEqual(levels);
  });

  test("passes over a level without items, and stops at the last one with some", () => {
    expect(unlocked([shown("word.a"), shown("word.b")]).vocabulaire).toBe(4);
    expect(unlocked(["word.a", "word.b", "word.c"].map(shown)).vocabulaire).toBe(4);
    expect(unlocked([shown("figure.a")]).figures).toBe(1);
  });

  test("an open level does not close again", () => {
    expect(unlocked([], { ...levels, vocabulaire: 2 }).vocabulaire).toBe(2);
  });

  test("only validated items are waited for", () => {
    const entries = [word("word.a", 1), word("word.draft", 1, "draft"), word("word.b", 2)];
    expect(unlocked([shown("word.a")], levels, entries).vocabulaire).toBe(2);
  });
});

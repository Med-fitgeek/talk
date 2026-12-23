import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { learningPaths, type PathStateInput } from "./path.ts";

const entry = (fields: object) => ({ status: "validated", ...fields }) as unknown as CorpusEntry;
const technique = (slug: string, level: number, order: number, requires?: string) =>
  entry({
    id: `technique.${slug}`,
    kind: "technique",
    module: "repartie",
    level,
    order,
    ...(requires === undefined ? {} : { requires }),
  });
const prep = entry({
  id: "framework.prep",
  kind: "framework",
  module: "structuration",
  level: 1,
  order: 1,
});
const word = (slug: string, level: number, status = "validated") =>
  entry({ id: `word.${slug}`, kind: "word", module: "vocabulaire", level, status });
const figure = (slug: string, level: number) =>
  entry({ id: `figure.${slug}`, kind: "figure", module: "figures", level });

const levels = { repartie: 1, structuration: 1, vocabulaire: 1, figures: 1, aisance: 1 };

const state = (
  itemId: string,
  cardType: string,
  status: PathStateInput["status"] = "learning",
): PathStateInput => ({
  itemId,
  cardType,
  status,
  firstReviewedAt: new Date("2026-12-01T08:00:00Z"),
});
const card = (itemId: string, status?: PathStateInput["status"]) =>
  state(itemId, "example-to-technique", status);

const paths = (
  corpus: CorpusEntry[],
  states: PathStateInput[] = [],
  over: Partial<typeof levels> = {},
) => learningPaths({ corpus, states, levels: { ...levels, ...over } });

const summary = (steps: readonly { id: string; state: string }[]) =>
  steps.map((step) => [step.id, step.state]);

describe("repartie path: one step per technique", () => {
  const corpus = [
    technique("b", 1, 2),
    technique("a", 1, 1),
    technique("c", 2, 3),
    technique("express", 2, 4, "framework.prep"),
  ];

  test("orders the steps by level then order, and locks the closed levels", () => {
    expect(summary(paths(corpus).repartie.steps)).toEqual([
      ["technique.a", "to-discover"],
      ["technique.b", "to-discover"],
      ["technique.c", "locked"],
      ["technique.express", "locked"],
    ]);
  });

  test("a presented technique is in progress until it is acquired", () => {
    const { repartie } = paths(corpus, [
      card("technique.a", "recognized"),
      card("technique.b", "acquired"),
    ]);
    expect(summary(repartie.steps).slice(0, 2)).toEqual([
      ["technique.a", "in-progress"],
      ["technique.b", "acquired"],
    ]);
    expect(repartie.acquired).toBe(1);
    expect(repartie.total).toBe(4);
    expect(repartie.current?.id).toBe("technique.a");
  });

  test("a technique that requires a framework opens with it, whatever the level", () => {
    const express = (states: PathStateInput[], level = 1) =>
      paths(corpus, states, { repartie: level }).repartie.steps.find(
        (step) => step.id === "technique.express",
      );
    expect(express([], 3)?.state).toBe("locked");
    expect(express([state("framework.prep", "framework-steps", "recognized")])?.state).toBe(
      "to-discover",
    );
    // Met already: a lapse on the framework does not take it back.
    expect(express([card("technique.express")])?.state).toBe("in-progress");
  });

  test("the current step is one in progress, else the next to discover, else none", () => {
    expect(paths(corpus).repartie.current?.id).toBe("technique.a");
    expect(paths(corpus, [card("technique.b")]).repartie.current?.id).toBe("technique.b");
    const done = [card("technique.a", "acquired"), card("technique.b", "acquired")];
    expect(paths(corpus, done).repartie.current).toBeNull();
  });

  test("leaves out what is not validated", () => {
    const draft = entry({
      id: "technique.d",
      kind: "technique",
      module: "repartie",
      level: 1,
      order: 9,
      status: "draft",
    });
    expect(paths([draft]).repartie).toMatchObject({ steps: [], total: 0, current: null });
  });
});

describe("structuration path: one step per framework", () => {
  test("follows the framework's card", () => {
    const step = (states: PathStateInput[]) => paths([prep], states).structuration.steps[0];
    expect(step([])?.state).toBe("to-discover");
    expect(step([state("framework.prep", "framework-steps", "recognized")])?.state).toBe(
      "in-progress",
    );
    expect(step([state("framework.prep", "framework-steps", "acquired")])?.state).toBe("acquired");
  });

  test("is locked above the learner's level", () => {
    const later = entry({
      id: "framework.later",
      kind: "framework",
      module: "structuration",
      level: 2,
      order: 2,
    });
    expect(paths([later]).structuration.steps[0]?.state).toBe("locked");
  });
});

describe("vocabulary and figures paths: one step per level", () => {
  const corpus = [
    word("a", 1),
    word("b", 1),
    word("c", 2),
    word("draft", 3, "draft"),
    figure("x", 1),
    figure("y", 4),
  ];

  test("makes a step of each level that has items", () => {
    const { vocabulaire, figures } = paths(corpus);
    expect(summary(vocabulaire.steps)).toEqual([
      ["vocabulaire.1", "to-discover"],
      ["vocabulaire.2", "locked"],
    ]);
    expect(figures.steps.map((step) => step.level)).toEqual([1, 4]);
  });

  test("counts the items seen and acquired; the level is acquired when all are", () => {
    const step = (states: PathStateInput[]) => paths(corpus, states).vocabulaire.steps[0];

    const some = step([state("word.a", "definition-to-word", "acquired")]);
    expect(some).toMatchObject({ state: "in-progress", seen: 1, acquired: 1 });

    const all = step([
      state("word.a", "definition-to-word", "acquired"),
      state("word.b", "definition-to-word", "acquired"),
    ]);
    expect(all).toMatchObject({ state: "acquired", seen: 2, acquired: 2 });
    expect(
      paths(corpus, [state("figure.x", "example-to-figure", "acquired")]).figures,
    ).toMatchObject({ acquired: 1, total: 2 });
  });

  test("gives each level its introduction, when it has one", () => {
    const introduction = entry({
      id: "introduction.vocabulaire-2",
      kind: "introduction",
      module: "vocabulaire",
      level: 2,
      text: "Ce niveau.",
    });
    const { vocabulaire, figures } = paths([...corpus, introduction]);
    expect(vocabulaire.steps.map((step) => step.introduction)).toEqual([null, "Ce niveau."]);
    expect(vocabulaire.steps.map((step) => step.items.length)).toEqual([2, 1]);
    expect(figures.steps[0]?.introduction).toBeNull();
  });

  test("reads an item's status from the card that carries its productions", () => {
    // Seen through its other card only: in progress, not new.
    const step = paths(corpus, [state("word.a", "word-to-definition", "recognized")]).vocabulaire
      .steps[0];
    expect(
      step?.kind === "level" && step.items.map(({ item, status }) => [item.id, status]),
    ).toEqual([
      ["word.a", "learning"],
      ["word.b", "new"],
    ]);
    expect(step).toMatchObject({ seen: 1, acquired: 0 });
  });
});

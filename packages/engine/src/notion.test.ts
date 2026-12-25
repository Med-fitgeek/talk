import type { CorpusEntry, NotionPathData, SessionPlan } from "@talk/shared";
import { beforeAll, describe, expect, test } from "vitest";

import { EXAMPLE_TO_FIGURE, FIGURE_TO_DEFINITION } from "./figure-review.ts";
import {
  discoverNotion,
  imposableTechniqueIds,
  isNotionStepOpen,
  lessonOf,
  NOTION_STEPS,
  notionStep,
  unfinishedNotion,
} from "./notion.ts";
import { type Reviews, createReviews, dueReviews } from "./review.ts";
import { type ReviewItem, discovery, planReviews, withoutSpentNotion } from "./review-session.ts";
import {
  cardsLeftToday,
  isStepDone,
  nextStep,
  recordSessionAttempt,
  recordSessionNotion,
} from "./session-progress.ts";
import { composeSession, summarizeSession } from "./session.ts";

const base = {
  module: "figures",
  level: 1,
  version: 1,
  status: "validated",
  validatedBy: "user",
  validatedAt: "2026-12-25",
  sources: [] as string[],
  body: "",
} as const;

const figure = (slug: string, order: number): Extract<CorpusEntry, { kind: "figure" }> => ({
  ...base,
  kind: "figure",
  id: `figure.${slug}`,
  order,
  name: slug,
  family: "analogie",
  definition: "Définition.",
  effect: "Effet.",
  oralUse: "Usage.",
  classicExamples: ["Un.", "Deux."],
  conversationExamples: ["Un.", "Deux."],
  confusions: [],
  overlaps: [],
});

const question = {
  question: "Laquelle ?",
  options: ["Une", "Autre"],
  answer: 0,
  explanation: "Parce que.",
};

const lesson = (slug: string): CorpusEntry => ({
  ...base,
  kind: "lesson",
  id: `lesson.${slug}`,
  target: `figure.${slug}`,
  idea: "Idée.",
  examples: ["a", "b", "c"].map((text) => ({ situation: "En famille", text })),
  trap: question,
  recognize: [question, question],
  applyTopics: ["a", "b", "c"],
  freeTopics: ["a", "b", "c", "d"],
  replies: ["a", "b"],
});

const metaphore = figure("metaphore", 1);
const comparaison = figure("comparaison", 2);
const corpus: CorpusEntry[] = [metaphore, comparaison, lesson("metaphore")];
const items: ReviewItem[] = [metaphore, comparaison];

const DAY1 = new Date("2026-12-25T10:00:00Z");
const DAY2 = new Date("2026-12-26T10:00:00Z");

let reviews: Reviews;
beforeAll(async () => {
  reviews = await createReviews();
});

const discovered = (now = DAY1) => discoverNotion({ reviews, item: metaphore, states: [], now });

const path = (done: number): NotionPathData => ({ itemId: metaphore.id, done });

describe("the path of a notion (ADR 0019)", () => {
  test("has five steps, taken in order", () => {
    expect(NOTION_STEPS).toEqual(["lesson", "recognize", "apply", "create", "reply"]);
    expect(notionStep(0)).toBe("lesson");
    expect(notionStep(3)).toBe("create");
    expect(notionStep(5)).toBeNull();
  });

  test("offline, the lesson and the recognition are done; the rest waits", () => {
    expect([0, 1, 2, 3, 4].map((done) => isNotionStepOpen(done, false))).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(isNotionStepOpen(2, true)).toBe(true);
    expect(isNotionStepOpen(5, true)).toBe(false);
  });

  test("only a figure with a validated lesson has one", () => {
    expect(lessonOf(corpus, metaphore.id)?.id).toBe("lesson.metaphore");
    expect(lessonOf(corpus, comparaison.id)).toBeNull();
    const draft = { ...lesson("comparaison"), status: "draft" } as CorpusEntry;
    expect(lessonOf([...corpus, draft], comparaison.id)).toBeNull();
  });

  test("an unfinished one is a discovered notion with steps left", () => {
    const states = discovered();
    const input = { corpus, items, states };
    expect(unfinishedNotion({ ...input, paths: [path(2)] })).toBe(metaphore.id);
    expect(unfinishedNotion({ ...input, paths: [path(5)] })).toBeNull();
    // Not discovered yet: it comes back as a new notion.
    expect(unfinishedNotion({ ...input, states: [], paths: [path(1)] })).toBeNull();
  });
});

describe("discovery at the end of step 2", () => {
  test("presents both cards, without a review", () => {
    const states = discovered();
    expect(states.map((s) => s.cardType)).toEqual([EXAMPLE_TO_FIGURE, FIGURE_TO_DEFINITION]);
    expect(states.every((s) => s.firstReviewedAt === DAY1 && s.status === "learning")).toBe(true);
  });

  test("its cards are due from the next day, not the same one", () => {
    const states = discovered();
    expect(dueReviews(states, new Date("2026-12-25T21:00:00Z"))).toEqual([]);
    expect(dueReviews(states, DAY2)).toHaveLength(2);
    // Midnight in Paris, not in UTC.
    expect(dueReviews(states, new Date("2026-12-25T23:30:00Z"))).toHaveLength(2);
    expect(planReviews({ items, states, now: DAY1 }).cards).toEqual([]);
  });

  test("leaves the cards already there", () => {
    const states = discovered();
    expect(discoverNotion({ reviews, item: metaphore, states, now: DAY2 })).toEqual([]);
  });

  test("counts as a discovery of the day", () => {
    const states = discovered();
    const itemIds = new Set(items.map((i) => i.id));
    expect(planReviews({ items, states, now: DAY1 }).newItemId).toBeNull();
    expect(discovery({ itemIds, items, states, now: DAY1 })).toEqual({
      kind: "today",
      itemId: comparaison.id,
    });
  });

  test("its first reviews, the next day, count towards the daily limit", () => {
    const log = [EXAMPLE_TO_FIGURE, FIGURE_TO_DEFINITION].map((cardType) => ({
      itemId: metaphore.id,
      cardType,
      reviewedAt: DAY2,
      firstPresentation: false,
    }));
    expect(cardsLeftToday(log, DAY2)).toBe(8);
  });
});

describe("the daily session with a notion", () => {
  const input = {
    minutes: 10 as const,
    corpus,
    items,
    states: [],
    levels: { repartie: 1, structuration: 1, vocabulaire: 1, figures: 1, aisance: 1 },
    log: [],
    lastProduction: null,
    lastRepartie: null,
    now: DAY1,
  };
  const notionSteps = (plan: SessionPlan) => plan.steps.filter((s) => s.kind === "notion");

  test("has the whole path instead of the new notion's cards, and no production", () => {
    const plan = composeSession({ ...input, notionPaths: [] });
    expect(plan.steps).toEqual([{ kind: "notion", itemId: metaphore.id, count: 5, done: 0 }]);
  });

  test("resumes a path left before its discovery", () => {
    const plan = composeSession({ ...input, notionPaths: [path(1)] });
    expect(notionSteps(plan)).toEqual([
      { kind: "notion", itemId: metaphore.id, count: 5, done: 1 },
    ]);
  });

  test("an unfinished path comes before a new notion, after the due reviews", () => {
    const plan = composeSession({
      ...input,
      states: discovered(),
      notionPaths: [path(3)],
      now: DAY2,
    });
    expect(plan.steps.map((s) => s.kind)).toEqual(["warmup", "notion"]);
    expect(plan.steps[0]).toMatchObject({ newItem: null });
    expect(notionSteps(plan)).toMatchObject([{ done: 3 }]);
  });

  test("a notion without a lesson is discovered as before", () => {
    const plan = composeSession({ ...input, items: [comparaison], notionPaths: [] });
    expect(plan.steps[0]).toMatchObject({ kind: "warmup", newItem: { itemId: comparaison.id } });
  });

  const plan: SessionPlan = {
    minutes: 10,
    steps: [{ kind: "notion", itemId: metaphore.id, count: 5, done: 0 }],
  };

  test("its progress follows the path, and offline stops after step 2", () => {
    const one = recordSessionNotion(plan, metaphore.id, 1);
    expect(nextStep(one, { online: false })).toBe(0);
    const two = recordSessionNotion(plan, metaphore.id, 2);
    expect(nextStep(two, { online: false })).toBeNull();
    expect(nextStep(two, { online: true })).toBe(0);
    const five = recordSessionNotion(plan, metaphore.id, 5);
    expect(five.steps.every(isStepDone)).toBe(true);
    expect(recordSessionNotion(plan, comparaison.id, 3)).toEqual(plan);
  });

  test("the drill of its last step is not one of the session's drills", () => {
    const withDrills: SessionPlan = { ...plan, steps: [...plan.steps] };
    expect(recordSessionAttempt(withDrills, "flash-drill")).toEqual(withDrills);
  });

  test("the closing counts it once discovered", () => {
    expect(summarizeSession(recordSessionNotion(plan, metaphore.id, 2), []).done.notions).toBe(1);
    expect(summarizeSession(recordSessionNotion(plan, metaphore.id, 1), []).done.notions).toBe(0);
  });

  test("is left out when another notion was discovered today before it was started", () => {
    const states = discoverNotion({ reviews, item: comparaison, states: [], now: DAY1 });
    const after = withoutSpentNotion(plan, { items, states, now: DAY1 });
    expect(after.steps).toEqual([{ kind: "notion", itemId: metaphore.id, count: 0, done: 0 }]);
  });
});

describe("a technique with a lesson (ADR 0022)", () => {
  const technique = {
    ...base,
    module: "repartie",
    kind: "technique",
    id: "technique.reformuler",
    order: 1,
    name: "Reformuler",
    principle: "Redire.",
    whenToUse: ["Souvent."],
    whenToAvoid: ["Parfois."],
    examples: [],
  } as CorpusEntry;
  const its = {
    ...lesson("reformuler"),
    target: technique.id,
  } as CorpusEntry;
  const state = (status: "learning" | "recognized" | "acquired") => ({
    itemId: technique.id,
    cardType: "example-to-technique",
    status,
  });

  test("has a path, like a figure; a framework has none yet", () => {
    expect(lessonOf([technique, its], technique.id)?.id).toBe("lesson.reformuler");
    const framework = { ...its, target: "framework.prep" } as CorpusEntry;
    expect(lessonOf([framework], "framework.prep")).toBeNull();
  });

  test("is imposed in drills once recognized and its lesson done", () => {
    const done = (n: number) => [{ itemId: technique.id, done: n }];
    expect(imposableTechniqueIds([state("recognized")], [])).toEqual([]);
    expect(imposableTechniqueIds([state("recognized")], done(1))).toEqual([]);
    expect(imposableTechniqueIds([state("learning")], done(5))).toEqual([]);
    expect(imposableTechniqueIds([state("recognized")], done(2))).toEqual([technique.id]);
    expect(imposableTechniqueIds([state("acquired")], done(5))).toEqual([technique.id]);
  });
});

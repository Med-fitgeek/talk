import type { SessionPlan } from "@talk/shared";
import { describe, expect, test } from "vitest";

import {
  cardsLeftToday,
  isStepDone,
  nextStep,
  recordSessionAttempt,
  recordSessionCard,
  warmupLeft,
} from "./session-progress.ts";

const card = (itemId: string, cardType = "definition-to-word") => ({ itemId, cardType });
const plan = (): SessionPlan => ({
  minutes: 10,
  steps: [
    {
      kind: "warmup",
      cards: [card("word.a")],
      newItem: { itemId: "word.b", cardTypes: ["definition-to-word", "word-to-definition"] },
      done: [],
    },
    { kind: "production", type: "talk", count: 1, done: 0 },
    { kind: "repartie", count: 4, done: 0 },
  ],
});

const answer = (p: SessionPlan, ...cards: ReturnType<typeof card>[]) =>
  cards.reduce(recordSessionCard, p);
const warmedUp = () =>
  answer(plan(), card("word.a"), card("word.b"), card("word.b", "word-to-definition"));

describe("progress of the daily session", () => {
  test("the warm-up is done once its cards and those of the new notion are answered", () => {
    const [step] = answer(plan(), card("word.a"), card("word.b")).steps;
    expect(step && isStepDone(step)).toBe(false);
    const [done] = warmedUp().steps;
    expect(done && isStepDone(done)).toBe(true);
  });

  test("a card outside the plan, or answered twice, does not count", () => {
    const [step] = answer(plan(), card("word.z"), card("word.a"), card("word.a")).steps;
    expect(step?.kind === "warmup" && step.done).toEqual([card("word.a")]);
  });

  test("an attempt counts for the step of its exercise", () => {
    let p = recordSessionAttempt(plan(), "speaking");
    p = recordSessionAttempt(p, "flash-drill");
    // A production does not count for a step made of a talk.
    p = recordSessionAttempt(p, "production");
    expect(p.steps.map((s) => (s.kind === "warmup" ? null : s.done))).toEqual([null, 1, 1]);
  });

  test("a joute counts for its step once its last turn is answered, a drill does not", () => {
    const joutePlan: SessionPlan = {
      minutes: 10,
      steps: [{ kind: "repartie", format: "joute", count: 1, done: 0 }],
    };
    const turn = (n: number) => ({ turn: n, turns: 4 });
    const done = (p: SessionPlan) => p.steps.map((s) => (s.kind === "warmup" ? null : s.done));
    expect(done(recordSessionAttempt(joutePlan, "flash-drill"))).toEqual([0]);
    expect(done(recordSessionAttempt(joutePlan, "joute", turn(3)))).toEqual([0]);
    expect(done(recordSessionAttempt(joutePlan, "joute", turn(4)))).toEqual([1]);
    expect(done(recordSessionAttempt(plan(), "joute", turn(4)))).toEqual([null, 0, 0]);
  });

  test("what is left of the warm-up: the new notion until one of its cards is answered", () => {
    const [step] = plan().steps;
    if (step?.kind !== "warmup") throw new Error("no warm-up");
    expect(warmupLeft(step)).toEqual({
      cards: [{ ...card("word.a"), state: null }],
      newItemId: "word.b",
    });
    const [later] = answer(plan(), card("word.a"), card("word.b")).steps;
    if (later?.kind !== "warmup") throw new Error("no warm-up");
    expect(warmupLeft(later)).toEqual({
      cards: [{ ...card("word.b", "word-to-definition"), state: null }],
      newItemId: null,
    });
  });
});

describe("nextStep", () => {
  test("is the first step left, in order", () => {
    expect(nextStep(plan(), { online: true })).toBe(0);
    expect(nextStep(warmedUp(), { online: true })).toBe(1);
  });

  test("offline, only the reviews are done; the other steps stay", () => {
    expect(nextStep(plan(), { online: false })).toBe(0);
    expect(nextStep(warmedUp(), { online: false })).toBeNull();
  });

  test("passes over a step that has nothing left to offer", () => {
    expect(nextStep(warmedUp(), { online: true, skipped: new Set([1]) })).toBe(2);
  });
});

describe("cardsLeftToday", () => {
  const now = new Date("2026-12-22T10:00:00Z");
  const before = new Date("2026-12-19T12:00:00Z");
  const line = (itemId: string, reviewedAt: Date, cardType?: string, firstPresentation = true) => ({
    ...card(itemId, cardType),
    reviewedAt,
    firstPresentation,
  });
  /** A card of an item known before, answered again. */
  const review = (itemId: string, at = now) => [
    line(itemId, before),
    line(itemId, at, undefined, false),
  ];

  test("ten a day, each card counted once, by Paris day", () => {
    expect(cardsLeftToday([], now)).toBe(10);
    const log = [
      ...review("word.a"),
      line("word.a", now),
      // Already the 22nd in Paris, then the 21st.
      ...review("word.b", new Date("2026-12-21T23:30:00Z")),
      ...review("word.c", new Date("2026-12-21T12:00:00Z")),
    ];
    expect(cardsLeftToday(log, now)).toBe(8);
    const many = Array.from({ length: 12 }, (_, i) => review(`word.${String(i)}`)).flat();
    expect(cardsLeftToday(many, now)).toBe(0);
  });

  test("the cards of a notion discovered today come on top (T10.1)", () => {
    const discovered = ["word.a", "word.b", "word.c"].flatMap((id) => [
      line(id, now),
      line(id, now, "word-to-definition"),
    ]);
    expect(cardsLeftToday(discovered, now)).toBe(10);
    expect(cardsLeftToday([...discovered, ...review("word.d")], now)).toBe(9);
    // The next day they are reviews like any other.
    const tomorrow = new Date("2026-12-23T10:00:00Z");
    expect(cardsLeftToday([...discovered, line("word.a", tomorrow)], tomorrow)).toBe(9);
  });
});

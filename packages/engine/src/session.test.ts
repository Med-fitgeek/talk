import type { Attempt, CorpusEntry, Session, SessionPlan } from "@talk/shared";
import { beforeAll, describe, expect, test } from "vitest";

import type { ReviewItem } from "./review-session.ts";
import { type ReviewState, type Reviews, createReviews, recordProduction } from "./review.ts";
import {
  composeSession,
  dailySession,
  lastProductionType,
  lastRepartieFormat,
  summarizeSession,
} from "./session.ts";

/** Only the fields the composition reads. */
const entry = (id: string, module: string) =>
  ({
    id,
    kind: id.split(".")[0],
    module,
    level: 1,
    status: "validated",
    register: "courant",
    suggestedTechniques: [],
  }) as unknown as CorpusEntry;

const prep = entry("framework.prep", "structuration") as ReviewItem;
const reformuler = entry("technique.reformuler", "repartie") as ReviewItem;
const words = ["a", "b", "c", "d"].map((w) => entry(`word.${w}`, "vocabulaire") as ReviewItem);
const items = [prep, reformuler, ...words];
const scenario = entry("scenario.pique", "repartie");
const topic = entry("topic.teletravail", "structuration");
const corpus = [prep, reformuler, ...words, scenario, topic];

const levels = { repartie: 1, structuration: 1, vocabulaire: 1, figures: 1, aisance: 1 };

let reviews: Reviews;
beforeAll(async () => {
  reviews = await createReviews();
});

const monday = new Date("2026-12-21T08:00:00Z");
const tuesday = new Date("2026-12-22T08:00:00Z");

const seen = (itemId: string, cardType: string, at: Date = monday) =>
  reviews.recordReview(reviews.newReviewState({ itemId, cardType, now: at }), "again", at);
const prepSeen = () => seen("framework.prep", "framework-steps");
const wordSeen = (slug: string) => [
  seen(`word.${slug}`, "definition-to-word"),
  seen(`word.${slug}`, "word-to-definition"),
];

function compose(overrides: Partial<Parameters<typeof composeSession>[0]> = {}) {
  return composeSession({
    minutes: 10,
    corpus,
    items,
    states: [],
    levels,
    log: [],
    lastProduction: null,
    lastRepartie: null,
    now: tuesday,
    ...overrides,
  });
}

const step = (plan: ReturnType<typeof compose>, kind: SessionPlan["steps"][number]["kind"]) =>
  plan.steps.find((s) => s.kind === kind);

describe("composeSession (F-50)", () => {
  test("warm-up, production, then repartie, with nothing done yet", () => {
    const plan = compose({ states: [prepSeen()] });
    expect(plan.minutes).toBe(10);
    expect(plan.steps).toEqual([
      {
        kind: "warmup",
        cards: [{ itemId: "framework.prep", cardType: "framework-steps" }],
        newItem: { itemId: "technique.reformuler", cardTypes: ["example-to-technique"] },
        done: [],
      },
      { kind: "production", type: "talk", count: 1, done: 0 },
      { kind: "repartie", count: 4, done: 0 },
    ]);
  });

  test("6 flash drills in a 15 minute session", () => {
    expect(step(compose({ minutes: 15 }), "repartie")).toMatchObject({ count: 6 });
  });

  test("on the first day: the new notion and the drills, no production", () => {
    expect(compose().steps.map((s) => s.kind)).toEqual(["warmup", "repartie"]);
  });

  test("leaves out the drills without a scenario", () => {
    const plan = compose({ corpus: corpus.filter((e) => e !== scenario) });
    expect(step(plan, "repartie")).toBeUndefined();
  });

  test("ten cards a day: those already answered today count (pedagogy.md)", () => {
    const states = words.flatMap((w) => wordSeen(w.id.slice("word.".length)));
    const line = (i: number, reviewedAt: Date) => ({
      itemId: `word.x${String(i)}`,
      cardType: "definition-to-word",
      reviewedAt,
      firstPresentation: reviewedAt === monday,
    });
    // Seven cards known since the day before, then reviewed on the day of the session.
    const before = Array.from({ length: 7 }, (_, i) => line(i, monday));
    const log = [...before, ...before.map((_, i) => line(i, tuesday))];
    const warmup = step(compose({ states, log }), "warmup");
    expect(warmup?.kind === "warmup" && warmup.cards).toHaveLength(3);
    const full = step(compose({ states, log: before }), "warmup");
    expect(full?.kind === "warmup" && full.cards).toHaveLength(8);
  });

  test("leaves out the warm-up when there is no card to answer", () => {
    expect(step(compose({ items: [] }), "warmup")).toBeUndefined();
  });
});

describe("production step", () => {
  const both = () => [prepSeen(), ...wordSeen("a"), ...wordSeen("b")];

  test("takes the type the last one did not use", () => {
    expect(step(compose({ states: both() }), "production")).toMatchObject({ type: "talk" });
    expect(step(compose({ states: both(), lastProduction: "items" }), "production")).toMatchObject({
      type: "talk",
    });
    expect(step(compose({ states: both(), lastProduction: "talk" }), "production")).toEqual({
      kind: "production",
      type: "items",
      count: 2,
      done: 0,
    });
  });

  test("three productions at most", () => {
    const states = ["a", "b", "c", "d"].flatMap(wordSeen);
    expect(step(compose({ states }), "production")).toMatchObject({ type: "items", count: 3 });
  });

  test("the other type replaces one with nothing to offer", () => {
    expect(
      step(compose({ states: [prepSeen()], lastProduction: "talk" }), "production"),
    ).toMatchObject({ type: "talk" });
    expect(step(compose({ states: wordSeen("a") }), "production")).toMatchObject({
      type: "items",
      count: 1,
    });
  });

  test("no talk without a topic, and nothing produced twice the same day", () => {
    const produced = (state: ReviewState) => recordProduction(state, { valid: true, at: tuesday });
    const states = [prepSeen(), ...wordSeen("a").map(produced)];
    const plan = compose({ states, corpus: corpus.filter((e) => e !== topic) });
    expect(step(plan, "production")).toBeUndefined();
  });
});

const session = (changes: Partial<Session>): Session => ({
  id: "8d3f4f3e-0c53-4c0a-9a53-0f4a4c1b2a10",
  profileId: "8d3f4f3e-0c53-4c0a-9a53-0f4a4c1b2a11",
  createdAt: monday,
  updatedAt: monday,
  kind: "daily",
  day: "2026-12-22",
  plan: { minutes: 10, steps: [] },
  startedAt: tuesday,
  endedAt: null,
  attemptIds: [],
  ...changes,
});

describe("dailySession: one a day, Paris time", () => {
  test("resumes today's unfinished session", () => {
    const today = session({});
    expect(dailySession([today], tuesday)).toEqual({ status: "resume", session: today });
  });

  test("a finished session is not started again", () => {
    const today = session({ endedAt: tuesday });
    expect(dailySession([today], tuesday)).toEqual({ status: "finished", session: today });
  });

  test("abandons yesterday's plan", () => {
    const yesterday = session({ day: "2026-12-21" });
    expect(dailySession([yesterday], tuesday)).toEqual({ status: "new" });
  });

  test("the day changes at midnight in Paris, not in UTC", () => {
    const today = session({});
    expect(dailySession([today], new Date("2026-12-22T22:59:00Z")).status).toBe("resume");
    expect(dailySession([today], new Date("2026-12-22T23:00:00Z")).status).toBe("new");
  });

  test("ignores other kinds of session", () => {
    expect(dailySession([session({ kind: "assessment" })], tuesday)).toEqual({ status: "new" });
  });
});

describe("lastProductionType", () => {
  const withProduction = (type: "talk" | "items", done: number, startedAt: Date) =>
    session({
      startedAt,
      plan: { minutes: 10, steps: [{ kind: "production", type, count: 1, done }] },
    });

  test("is the type of the latest session that used its production step", () => {
    const sessions = [
      withProduction("talk", 1, monday),
      withProduction("items", 1, tuesday),
      withProduction("talk", 0, new Date("2026-12-23T08:00:00Z")),
    ];
    expect(lastProductionType(sessions)).toBe("items");
  });

  test("is null before the first production", () => {
    expect(lastProductionType([session({})])).toBeNull();
  });
});

const mark = (score: number) => ({ score, justification: "J" });

const drill = (
  [pertinence, ton, concision, effet]: [number, number, number, number],
  improvement: string,
) => ({
  answerMode: "text" as const,
  metrics: { latencyMs: 1000, wordsPerMinute: null },
  evaluation: {
    rubricVersion: "repartie-v1",
    criteria: {
      pertinence: mark(pertinence),
      ton: mark(ton),
      concision: mark(concision),
      effet: mark(effet),
    },
    detectedTechniques: [],
    improvement,
    modelAnswers: [
      { technique: "technique.reformuler", text: "A" },
      { technique: "technique.reformuler", text: "B" },
    ],
    privacyFlag: false,
  },
});

const noPlan: SessionPlan = { minutes: 10, steps: [] };
const summary = (attempts: Pick<Attempt, "answerMode" | "metrics" | "evaluation">[]) =>
  summarizeSession(noPlan, attempts);

describe("summarizeSession: the closing, computed on the device", () => {
  test("says what was done", () => {
    const plan: SessionPlan = {
      minutes: 10,
      steps: [
        {
          kind: "warmup",
          cards: [],
          newItem: null,
          done: [{ itemId: "word.a", cardType: "definition-to-word" }],
        },
        { kind: "production", type: "items", count: 3, done: 2 },
        { kind: "repartie", count: 4, done: 4 },
      ],
    };
    expect(summarizeSession(plan, [])).toEqual({
      done: { cards: 1, notions: 0, talks: 0, productions: 2, drills: 4, joutes: 0 },
      strength: null,
      weakness: null,
    });
  });

  test("strength and weakness are the best and worst criterion means", () => {
    const result = summary([
      drill([3, 2, 1, 2], "Raccourcis."),
      drill([3, 2, 0, 2], "Coupe la justification."),
    ]);
    expect(result.strength).toEqual({ rubricVersion: "repartie-v1", criterion: "pertinence" });
    expect(result.weakness).toEqual({
      rubricVersion: "repartie-v1",
      criterion: "concision",
      improvement: "Coupe la justification.",
    });
  });

  test("the advice comes from the worst graded attempt on that criterion", () => {
    const result = summary([
      drill([3, 3, 0, 3], "Du premier."),
      drill([1, 1, 0, 1], "Du plus faible."),
      drill([2, 2, 2, 2], "Du meilleur."),
    ]);
    expect(result.weakness).toMatchObject({
      criterion: "concision",
      improvement: "Du plus faible.",
    });
  });

  test("skips attempts without an evaluation", () => {
    const waiting = { ...drill([0, 0, 0, 0], "x"), evaluation: null };
    expect(summary([waiting])).toMatchObject({ strength: null, weakness: null });
  });

  test("grades the time of a talk as its feedback does (ADR 0011)", () => {
    const talk = {
      answerMode: "voice" as const,
      metrics: {
        latencyMs: null,
        wordsPerMinute: 120,
        durationMs: 90_000,
        targetMs: 60_000,
        cutAtLimit: true,
      },
      evaluation: {
        rubricVersion: "structuration-v1",
        criteria: { cadre: mark(2), clarte: mark(3), appuis: mark(2), enchainements: mark(2) },
        concision: mark(3),
        breakdown: {},
        improvement: "Conclus plus tôt.",
        restructured: "R",
        privacyFlag: false,
      },
    };
    expect(summary([talk]).weakness).toEqual({
      rubricVersion: "structuration-v1",
      criterion: "concision",
      improvement: "Conclus plus tôt.",
    });
  });

  test("a production offers its correction, or else its better example", () => {
    const production = (correction: string | null) => ({
      answerMode: "text" as const,
      metrics: { latencyMs: null, wordsPerMinute: null },
      evaluation: {
        rubricVersion: "production-v1",
        criteria: { exactitude: mark(1), naturel: mark(2), registre: mark(3) },
        correction,
        betterExample: "Un meilleur exemple.",
        privacyFlag: false,
      },
    });
    expect(summary([production("La correction.")]).weakness?.improvement).toBe("La correction.");
    expect(summary([production(null)]).weakness?.improvement).toBe("Un meilleur exemple.");
  });
});

describe("composeSession and the test versions (ADR 0012)", () => {
  test("counts neither a reserved scenario nor a reserved topic", () => {
    const reserved = corpus.map((e) => (e === scenario || e === topic ? { ...e, form: 1 } : e));
    const plan = compose({ corpus: reserved as CorpusEntry[], states: [prepSeen()] });
    expect(plan.steps.map((s) => s.kind)).toEqual(["warmup"]);
  });
});

describe("repartie step with the joute (ADR 0013)", () => {
  const persona = {
    ...entry("persona.client", "repartie"),
    register: "pro-assertif",
  } as CorpusEntry;
  const withPersona = [...corpus, persona];
  const level2 = { ...levels, repartie: 2 };
  const repartie = (overrides: Partial<Parameters<typeof composeSession>[0]>) =>
    step(compose({ corpus: withPersona, levels: level2, ...overrides }), "repartie");

  test("is made of drills at level 1", () => {
    expect(repartie({ levels })).toEqual({ kind: "repartie", count: 4, done: 0 });
  });

  test("alternates between a joute and drills from level 2", () => {
    const joute = { kind: "repartie", format: "joute", count: 1, done: 0 };
    expect(repartie({})).toEqual(joute);
    expect(repartie({ lastRepartie: "drills" })).toEqual(joute);
    expect(repartie({ lastRepartie: "joute" })).toEqual({ kind: "repartie", count: 4, done: 0 });
  });

  test("takes the one that has something to offer", () => {
    expect(repartie({ corpus })).toEqual({ kind: "repartie", count: 4, done: 0 });
    expect(
      repartie({ corpus: withPersona.filter((e) => e !== scenario), lastRepartie: "joute" }),
    ).toMatchObject({ format: "joute" });
  });

  test("remembers the format last played", () => {
    const at = (day: string, format: "joute" | undefined, done: number) => ({
      startedAt: new Date(`${day}T08:00:00Z`),
      plan: {
        minutes: 10 as const,
        steps: [{ kind: "repartie" as const, ...(format ? { format } : {}), count: 4, done }],
      },
    });
    expect(lastRepartieFormat([])).toBeNull();
    expect(lastRepartieFormat([at("2026-12-20", "joute", 1), at("2026-12-21", undefined, 2)])).toBe(
      "drills",
    );
    // A joute left before its end was not played.
    expect(lastRepartieFormat([at("2026-12-21", "joute", 0), at("2026-12-20", "joute", 1)])).toBe(
      "joute",
    );
  });

  test("counts the joute in the closing, with its tip as the way forward", () => {
    const attempt = {
      answerMode: "text" as const,
      metrics: { latencyMs: 1000, wordsPerMinute: null },
      evaluation: {
        rubricVersion: "repartie-v1",
        criteria: { pertinence: mark(3), ton: mark(2), concision: mark(1), effet: mark(2) },
        detectedTechniques: [],
        tip: "Conclus par une question.",
        privacyFlag: false,
      },
    };
    const plan: SessionPlan = {
      minutes: 10,
      steps: [{ kind: "repartie", format: "joute", count: 1, done: 1 }],
    };
    expect(summarizeSession(plan, [attempt])).toMatchObject({
      done: { joutes: 1, drills: 0 },
      weakness: { criterion: "concision", improvement: "Conclus par une question." },
    });
  });
});

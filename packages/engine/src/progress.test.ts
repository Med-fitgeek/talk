import { ASSESSMENT_CONSTRAINT, type Attempt } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { acquiredItems, weeklyProgress, weekOf } from "./progress.ts";

const grade = (score: number) => ({ score, justification: "Note." });

/** Wednesday 2026-12-23 in Paris; its week starts on Monday the 21st. */
const NOW = new Date("2026-12-23T10:00:00Z");
const THIS_WEEK = new Date("2026-12-22T10:00:00Z");
const LAST_WEEK = new Date("2026-12-15T10:00:00Z");

function attempt(over: Partial<Attempt>): Attempt {
  return {
    id: "a",
    createdAt: THIS_WEEK,
    exerciseType: "flash-drill",
    itemIds: ["scenario.un"],
    prompt: { situation: "", instruction: "", constraints: [] },
    answerMode: "voice",
    answerText: "Oui.",
    metrics: { latencyMs: null, wordsPerMinute: null },
    evaluation: null,
    selfEvaluation: null,
    ...over,
  } as Attempt;
}

const drill = (scores: [number, number, number, number]) => ({
  rubricVersion: "repartie-v1",
  criteria: {
    pertinence: grade(scores[0]),
    ton: grade(scores[1]),
    concision: grade(scores[2]),
    effet: grade(scores[3]),
  },
  detectedTechniques: [],
  improvement: "Une piste.",
  modelAnswers: [
    { technique: "technique.a", text: "A" },
    { technique: "technique.b", text: "B" },
  ],
  privacyFlag: false,
});

const talk = {
  rubricVersion: "structuration-v1",
  criteria: { cadre: grade(3), clarte: grade(2), appuis: grade(1), enchainements: grade(2) },
  concision: grade(3),
  breakdown: {},
  improvement: "Une piste.",
  restructured: "Oui.",
  privacyFlag: false,
};

const production = (exactitude: number, naturel: number) => ({
  rubricVersion: "production-v1",
  criteria: { exactitude: grade(exactitude), naturel: grade(naturel), registre: grade(2) },
  correction: null,
  betterExample: "Mieux.",
  privacyFlag: false,
});

const progress = (input: Partial<Parameters<typeof weeklyProgress>[0]>) =>
  weeklyProgress({ attempts: [], logs: [], sessions: [], now: NOW, ...input });

describe("weekOf", () => {
  test("is the Monday of the Paris week", () => {
    expect(weekOf(new Date("2026-12-27T22:30:00Z"))).toBe("2026-12-21");
    // Already Monday in Paris.
    expect(weekOf(new Date("2026-12-27T23:30:00Z"))).toBe("2026-12-28");
  });
});

describe("weeklyProgress (F-55)", () => {
  test("counts 0 in rapidite for a drill left without an answer (repartie-v1)", () => {
    const fast = attempt({
      evaluation: drill([2, 2, 2, 2]),
      metrics: { latencyMs: 1000, wordsPerMinute: null },
    });
    const silent = attempt({ answerText: "" });
    // Answered but not evaluated (offline): nothing to plot yet.
    const pending = attempt({ metrics: { latencyMs: 1000, wordsPerMinute: null } });

    const { repartie } = progress({ attempts: [fast, silent, pending] });
    expect(repartie.rapidite).toEqual([1.5]);
    expect(repartie.pertinence).toEqual([2]);
    expect(progress({ attempts: [silent] }).repartie.rapidite).toEqual([0]);
  });

  test("plots the turns of a debriefed joute with the drills, a silent one counting 0", () => {
    const { detectedTechniques, criteria, rubricVersion, privacyFlag } = drill([3, 3, 3, 3]);
    const graded = { rubricVersion, criteria, detectedTechniques, tip: "Une piste.", privacyFlag };
    const zero = drill([0, 0, 0, 0]).criteria;
    const joute = (over: Partial<Attempt>) =>
      attempt({
        exerciseType: "joute",
        prompt: { situation: "", instruction: "", constraints: ["timeLimitSeconds:20"] },
        metrics: { latencyMs: 2000, wordsPerMinute: null },
        ...over,
      });
    const { repartie, latencyMs } = progress({
      attempts: [
        joute({ evaluation: graded }),
        joute({
          answerText: "",
          metrics: { latencyMs: null, wordsPerMinute: null },
          evaluation: { ...graded, criteria: zero },
        }),
        // A joute left before its end: never debriefed, not plotted.
        joute({ answerText: "", metrics: { latencyMs: null, wordsPerMinute: null } }),
      ],
    });
    expect(repartie.ton).toEqual([1.5]);
    expect(repartie.rapidite).toEqual([1.5]);
    expect(latencyMs.voice).toEqual([2000]);
  });

  test("runs from the first week with data to the current one, at most 12", () => {
    expect(progress({}).weeks).toEqual(["2026-12-21"]);
    expect(progress({ attempts: [attempt({ createdAt: LAST_WEEK })] }).weeks).toEqual([
      "2026-12-14",
      "2026-12-21",
    ]);
    const old = attempt({ createdAt: new Date("2026-06-01T10:00:00Z") });
    expect(progress({ attempts: [old] }).weeks).toHaveLength(12);
  });

  test("averages each repartie criterion, rapidite measured by the app", () => {
    const { repartie } = progress({
      attempts: [
        attempt({
          evaluation: drill([3, 2, 1, 0]),
          metrics: { latencyMs: 2000, wordsPerMinute: null },
        }),
        attempt({
          evaluation: drill([1, 2, 3, 2]),
          metrics: { latencyMs: 8000, wordsPerMinute: null },
        }),
        attempt({ createdAt: LAST_WEEK }),
      ],
    });
    expect(repartie).toEqual({
      pertinence: [null, 2],
      ton: [null, 2],
      concision: [null, 2],
      effet: [null, 1],
      // 2 s of 20 is 3, 8 s is 2.
      rapidite: [null, 2.5],
    });
  });

  test("takes the median delay of the drills of each mode and the mean speaking rate", () => {
    const at = (answerMode: "voice" | "text", latencyMs: number, wordsPerMinute: number | null) =>
      attempt({ answerMode, metrics: { latencyMs, wordsPerMinute } });
    const result = progress({
      attempts: [
        at("voice", 1000, 100),
        at("voice", 2000, 140),
        at("voice", 9000, null),
        at("text", 4000, null),
        // Not a drill: its delay does not count (PRD, section 3).
        attempt({
          exerciseType: "speaking",
          metrics: { latencyMs: 60_000, wordsPerMinute: null },
        }),
      ],
    });
    expect(result.latencyMs).toEqual({ voice: [2000], text: [4000] });
    expect(result.wordsPerMinute).toEqual([120]);
  });

  test("scores the structure of PREP talks, concision capped on time", () => {
    const speaking = (framework: string, durationMs: number) =>
      attempt({
        exerciseType: "speaking",
        itemIds: ["topic.un", framework],
        evaluation: talk,
        metrics: { latencyMs: null, wordsPerMinute: null, durationMs, targetMs: 60_000 },
      });
    // (3+2+1+2+3)/5 on time; over time, concision is at most 1.
    expect(
      progress({ attempts: [speaking("framework.prep", 50_000), speaking("framework.sbi", 1)] })
        .structure,
    ).toEqual([2.2]);
    expect(progress({ attempts: [speaking("framework.prep", 70_000)] }).structure).toEqual([1.8]);
  });

  test("counts, from the start, the words and figures once used correctly", () => {
    const used = (itemId: string, createdAt: Date, evaluation: unknown) =>
      attempt({
        exerciseType: "production",
        itemIds: [itemId],
        createdAt,
        evaluation: evaluation as Attempt["evaluation"],
      });
    expect(
      progress({
        attempts: [
          used("word.old", new Date("2026-06-01T10:00:00Z"), production(2, 2)),
          used("word.a", LAST_WEEK, production(3, 2)),
          used("word.b", LAST_WEEK, production(3, 1)),
          used("word.a", THIS_WEEK, production(3, 3)),
          used("figure.c", THIS_WEEK, production(2, 2)),
        ],
      }).activeVocabulary.slice(-2),
    ).toEqual([2, 3]);
  });

  test("gives the retention rate without first presentations", () => {
    const log = (success: boolean, firstPresentation = false) => ({
      reviewedAt: THIS_WEEK,
      success,
      firstPresentation,
    });
    expect(
      progress({ logs: [log(true), log(true), log(true), log(false), log(false, true)] }).retention,
    ).toEqual([0.75]);
  });

  test("measures the gap between self-evaluation and Claude's", () => {
    const rated = attempt({
      evaluation: drill([3, 2, 1, 0]),
      selfEvaluation: {
        rubricVersion: "repartie-v1",
        scores: { pertinence: 1, ton: 2, concision: 2, effet: 1 },
      },
    });
    // Gaps of 2, 0, 1 and 1.
    expect(progress({ attempts: [rated, attempt({})] }).selfGap).toEqual([1]);
  });

  test("counts the finished daily sessions of each week", () => {
    const session = (kind: "daily" | "free", day: string, ended: boolean) => ({
      kind,
      day,
      endedAt: ended ? NOW : null,
    });
    expect(
      progress({
        sessions: [
          session("daily", "2026-12-15", true),
          session("daily", "2026-12-22", true),
          session("daily", "2026-12-23", false),
          session("free", "2026-12-23", true),
        ],
      }).sessions,
    ).toEqual([1, 1]);
  });

  test("leaves the attempts of a test out of every curve", () => {
    const inTest = attempt({
      createdAt: LAST_WEEK,
      evaluation: drill([3, 3, 3, 3]),
      metrics: { latencyMs: 1000, wordsPerMinute: 120 },
      prompt: { situation: "", instruction: "", constraints: [ASSESSMENT_CONSTRAINT] },
    });
    const result = progress({ attempts: [inTest] });
    expect(result.weeks).toEqual(["2026-12-21"]);
    expect(result.repartie.pertinence).toEqual([null]);
    expect(result.latencyMs.voice).toEqual([null]);
  });
});

describe("acquiredItems (PRD, section 3)", () => {
  test("counts each word and figure acquired once, whatever its cards", () => {
    const state = (itemId: string, status: "recognized" | "acquired") => ({ itemId, status });
    expect(
      acquiredItems([
        state("word.a", "acquired"),
        state("word.a", "acquired"),
        state("figure.b", "acquired"),
        state("word.c", "recognized"),
        state("technique.d", "acquired"),
      ]),
    ).toBe(2);
  });
});

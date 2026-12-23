import type { Assessment, Attempt, CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import {
  assessmentItems,
  assessmentScores,
  gradeSentence,
  nextAssessmentItem,
  proposeAssessment,
} from "./assessment.ts";

const run = (form: 1 | 2 | 3, completedAt: string | null, scored = true) =>
  ({
    form,
    completedAt: completedAt === null ? null : new Date(completedAt),
    scores: completedAt !== null && scored ? {} : null,
    createdAt: new Date(completedAt ?? "2027-03-01T08:00:00Z"),
  }) as unknown as Assessment;

describe("proposeAssessment (ADR 0012)", () => {
  const now = new Date("2027-01-30T10:00:00Z");

  test("proposes the start test, version 1, until one is finished", () => {
    expect(proposeAssessment([], now)).toEqual({ status: "due", kind: "baseline", form: 1 });
  });

  test("resumes an unfinished test", () => {
    const unfinished = run(1, null);
    expect(proposeAssessment([unfinished], now)).toEqual({
      status: "resume",
      assessment: unfinished,
    });
  });

  test("proposes a check-up with the next version 28 days after the last test ended", () => {
    const last = run(1, "2027-01-02T20:00:00Z");
    expect(proposeAssessment([last], new Date("2027-01-29T22:00:00Z"))).toEqual({
      status: "none",
    });
    expect(proposeAssessment([last], now)).toEqual({ status: "due", kind: "monthly", form: 2 });
  });

  test("goes back to version 1 after version 3", () => {
    const tests = [run(3, "2027-01-01T08:00:00Z"), run(2, "2026-12-01T08:00:00Z")];
    expect(proposeAssessment(tests, now)).toEqual({ status: "due", kind: "monthly", form: 1 });
  });

  test("offers the results not computed yet, until the next test is due", () => {
    const unscored = run(1, "2027-01-20T08:00:00Z", false);
    expect(proposeAssessment([unscored], now)).toEqual({ status: "results", assessment: unscored });
    expect(proposeAssessment([unscored], new Date("2027-03-01T08:00:00Z"))).toMatchObject({
      status: "due",
    });
  });
});

const item = (id: string, extra: object = {}) =>
  ({
    id,
    kind: id.split(".")[0],
    status: "validated",
    form: 1,
    ...extra,
  }) as unknown as CorpusEntry;

describe("assessmentItems (ADR 0012)", () => {
  const corpus = [
    item("excerpt.a"),
    item("sentence.a"),
    item("topic.a"),
    item("scenario.b"),
    item("scenario.a"),
    item("scenario.other", { form: 2 }),
    item("scenario.training", { form: undefined }),
    item("word.a", { form: "mot" }),
  ];

  test("drills, talks, sentences then excerpts of the version, by id", () => {
    expect(assessmentItems(corpus, 1).map((e) => e.id)).toEqual([
      "scenario.a",
      "scenario.b",
      "topic.a",
      "sentence.a",
      "excerpt.a",
    ]);
  });

  test("the next item is the first one without an answer", () => {
    const items = assessmentItems(corpus, 1);
    const attempts = [{ id: "1", itemIds: ["scenario.a"] }] as unknown as Attempt[];
    const progress = {
      attemptIds: ["1"],
      answers: [{ itemId: "sentence.a", answer: "x", correct: false }],
    };
    expect(nextAssessmentItem(items, progress, attempts)?.id).toBe("scenario.b");
    expect(
      nextAssessmentItem(items, { ...progress, attemptIds: ["1", "2", "3"] }, [
        ...attempts,
        { id: "2", itemIds: ["scenario.b"] },
        { id: "3", itemIds: ["topic.a", "framework.prep"] },
      ])?.id,
    ).toBe("excerpt.a");
  });
});

describe("gradeSentence (ADR 0012)", () => {
  const accepted = ["élaborer", "dresser"];

  test("accepts any accepted form, with the tolerance of definition-to-word", () => {
    expect(gradeSentence(accepted, " Elaborer ")).toBe(true);
    expect(gradeSentence(accepted, "dresser")).toBe(true);
  });

  test("refuses an agreed form, another word and no answer", () => {
    for (const answer of ["élaboré", "faire", ""]) {
      expect(gradeSentence(accepted, answer)).toBe(false);
    }
  });
});

const criterion = (score: number) => ({ score, justification: "j" });
const drill = (answerText: string, latencyMs: number | null, score: number | null) =>
  ({
    exerciseType: "flash-drill",
    answerMode: "voice",
    answerText,
    metrics: { latencyMs, wordsPerMinute: answerText === "" ? null : 150 },
    evaluation:
      score === null
        ? null
        : {
            rubricVersion: "repartie-v1",
            criteria: {
              pertinence: criterion(score),
              ton: criterion(score),
              concision: criterion(score),
              effet: criterion(score),
            },
            detectedTechniques: [],
            improvement: "i",
            modelAnswers: [
              { technique: "a", text: "b" },
              { technique: "c", text: "d" },
            ],
            privacyFlag: false,
          },
  }) as unknown as Attempt;
const talk = (durationMs: number) =>
  ({
    exerciseType: "speaking",
    answerMode: "voice",
    answerText: "Un avis.",
    metrics: { latencyMs: 900, wordsPerMinute: 120, durationMs, targetMs: 60_000 },
    evaluation: {
      rubricVersion: "structuration-v1",
      criteria: {
        cadre: criterion(3),
        clarte: criterion(3),
        appuis: criterion(3),
        enchainements: criterion(3),
      },
      concision: criterion(3),
      breakdown: {},
      improvement: "i",
      restructured: "r",
      privacyFlag: false,
    },
  }) as unknown as Attempt;

describe("assessmentScores (ADR 0012)", () => {
  const answers = [
    { itemId: "sentence.a", answer: "dresser", correct: true },
    { itemId: "sentence.b", answer: "", correct: false },
    { itemId: "excerpt.a", answer: "figure.litote", correct: true },
  ];

  test("is not computed while an evaluation is missing", () => {
    expect(assessmentScores({ attempts: [drill("Oui.", 1000, null)], answers })).toBeNull();
  });

  test("aggregates each indicator, a drill left unanswered scoring 0", () => {
    const attempts = [drill("Oui.", 2000, 3), drill("", null, null), talk(70_000)];
    expect(assessmentScores({ attempts, answers })).toEqual({
      repartie: { pertinence: 1.5, ton: 1.5, concision: 1.5, effet: 1.5, rapidite: 1.5 },
      // Past the time aimed at, concision is capped at 1 (ADR 0011): (3 * 4 + 1) / 5.
      structure: 2.6,
      // Drills only (PRD, section 3): the talk's 900 ms does not count.
      latencyMs: 2000,
      wordsPerMinute: 135,
      sentences: { correct: 1, total: 2 },
      excerpts: { correct: 1, total: 1 },
    });
  });
});

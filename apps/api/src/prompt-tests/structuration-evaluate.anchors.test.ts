// Anchor test of structuration-evaluate (see harness.ts for how to run it).
import { resolve } from "node:path";

import { loadCorpus, validatedEntries } from "@talk/corpus";
import {
  STRUCTURATION_ANCHORS,
  STRUCTURATION_EVALUATE_ID,
  type StructurationAnchor,
  buildStructurationEvaluatePrompt,
} from "@talk/prompts";
import type { CorpusEntry, StructurationEvaluateRequest } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { API_KEY, EVAL_API_URL, RUN, checkGrades, grade, selected } from "./harness.ts";

function requestFor(
  anchor: StructurationAnchor,
  entries: readonly CorpusEntry[],
): StructurationEvaluateRequest {
  const framework = entries.find((e) => e.kind === "framework" && e.id === "framework.prep");
  const topic = entries.find((e) => e.kind === "topic" && e.id === anchor.topicId);
  if (framework?.kind !== "framework" || topic?.kind !== "topic") {
    throw new Error(`${anchor.id}: PREP or ${anchor.topicId} is not a validated item`);
  }
  const { id, name, steps } = framework;
  return {
    exerciseType: "speaking",
    rubricVersion: "structuration-v1",
    framework: { id, name, steps },
    topic: { id: topic.id, question: topic.question },
    answerMode: anchor.answerMode,
    answer: anchor.answer,
    metrics: { durationMs: anchor.durationMs, targetMs: anchor.targetMs },
  };
}

describe.skipIf(!RUN)("structuration-evaluate anchors (real API)", () => {
  test("every anchor is graded", () => {
    const waiting = STRUCTURATION_ANCHORS.filter((a) => a.grades === undefined);
    expect(waiting.map((a) => a.id)).toEqual([]);
    expect(API_KEY || EVAL_API_URL, "Set ANTHROPIC_API_KEY or EVAL_API_URL").not.toBe("");
  });

  test("test anchors are graded within 1 point, mean gap under 0.5 per criterion", async () => {
    const corpus = await loadCorpus(resolve(import.meta.dirname, "../../../../content"));
    const entries = validatedEntries(corpus);
    const anchors = selected(
      STRUCTURATION_ANCHORS.filter((a) => a.use === "test" && a.gradedBy !== "claude-proposal"),
    ).flatMap((a) => (a.grades ? [{ ...a, grades: a.grades }] : []));
    // No call, and no empty report, while an anchor waits for its grades.
    expect(STRUCTURATION_ANCHORS.every((a) => a.grades !== undefined)).toBe(true);
    const outputs = await Promise.all(
      anchors.map(async (anchor) => {
        const request = requestFor(anchor, entries);
        const graded = await grade(anchor.id, request, buildStructurationEvaluatePrompt(request));
        // "concision et temps" sits beside the other criteria in the schema.
        const { criteria, concision } = graded.evaluation;
        return { ...graded, evaluation: { criteria: { ...criteria, concision } } };
      }),
    );
    await checkGrades({
      promptId: STRUCTURATION_EVALUATE_ID,
      promptDir: "structuration-evaluate",
      anchors,
      outputs,
    });
  }, 180_000);
});

// Anchor test of repartie-evaluate (see harness.ts for how to run it).
import { resolve } from "node:path";

import { loadCorpus, validatedEntries } from "@talk/corpus";
import {
  ANCHORS,
  type Anchor,
  REPARTIE_EVALUATE_ID,
  buildRepartieEvaluatePrompt,
} from "@talk/prompts";
import type { FlashDrillEvaluateRequest, TechniqueCard } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { API_KEY, EVAL_API_URL, RUN, checkGrades, grade, selected } from "./harness.ts";

async function levelOneTechniques(): Promise<TechniqueCard[]> {
  const corpus = await loadCorpus(resolve(import.meta.dirname, "../../../../content"));
  return validatedEntries(corpus).flatMap((entry) =>
    entry.kind === "technique" && entry.level === 1
      ? [
          {
            id: entry.id,
            name: entry.name,
            principle: entry.principle,
            whenToUse: entry.whenToUse,
            whenToAvoid: entry.whenToAvoid,
          },
        ]
      : [],
  );
}

function requestFor(anchor: Anchor, techniques: TechniqueCard[]): FlashDrillEvaluateRequest {
  return {
    exerciseType: "flash-drill",
    rubricVersion: "repartie-v1",
    scenario: anchor.scenario,
    techniques,
    imposedTechniqueId: anchor.imposedTechniqueId,
    timeLimitSeconds: 20,
    answer: anchor.answer,
    metrics: { latencyMs: null, wordsPerMinute: null },
  };
}

describe.skipIf(!RUN)("repartie-evaluate anchors (real API)", () => {
  test("no anchor is a draft proposal", () => {
    const drafts = ANCHORS.filter((a) => a.gradedBy === "claude-proposal").map((a) => a.id);
    expect(
      drafts,
      "Confirm these grades in packages/prompts/src/repartie-evaluate/anchors.ts",
    ).toEqual([]);
    expect(API_KEY || EVAL_API_URL, "Set ANTHROPIC_API_KEY or EVAL_API_URL").not.toBe("");
  });

  test("test anchors are graded within 1 point, mean gap under 0.5 per criterion", async () => {
    const techniques = await levelOneTechniques();
    const anchors = selected(
      ANCHORS.filter((a) => a.use === "test" && a.gradedBy !== "claude-proposal"),
    );
    const outputs = await Promise.all(
      anchors.map((anchor) => {
        const request = requestFor(anchor, techniques);
        return grade(anchor.id, request, buildRepartieEvaluatePrompt(request));
      }),
    );
    await checkGrades({
      promptId: REPARTIE_EVALUATE_ID,
      promptDir: "repartie-evaluate",
      anchors,
      outputs,
    });
  }, 180_000);
});

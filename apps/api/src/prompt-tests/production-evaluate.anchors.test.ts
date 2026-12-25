// Anchor test of production-evaluate (see harness.ts for how to run it).
import { resolve } from "node:path";

import { loadCorpus, validatedEntries } from "@talk/corpus";
import {
  PRODUCTION_ANCHORS,
  PRODUCTION_EVALUATE_ID,
  type ProductionAnchor,
  buildProductionEvaluatePrompt,
} from "@talk/prompts";
import {
  type ProductionEvaluateRequest,
  type ProductionItemCard,
  productionItemCard,
} from "@talk/shared";
import { describe, expect, test } from "vitest";

import { API_KEY, EVAL_API_URL, RUN, checkGrades, grade, selected } from "./harness.ts";

async function itemCards(): Promise<Map<string, ProductionItemCard>> {
  const corpus = await loadCorpus(resolve(import.meta.dirname, "../../../../content"));
  return new Map(
    validatedEntries(corpus).flatMap((entry) =>
      entry.kind === "word" || entry.kind === "figure"
        ? [[entry.id, productionItemCard(entry)] as const]
        : [],
    ),
  );
}

function requestFor(
  anchor: ProductionAnchor,
  cards: Map<string, ProductionItemCard>,
): ProductionEvaluateRequest {
  const item = cards.get(anchor.item.id);
  if (!item) throw new Error(`${anchor.item.id} is not a validated item`);
  return {
    exerciseType: "production",
    rubricVersion: "production-v1",
    item,
    register: anchor.register,
    ...(anchor.topic === undefined ? {} : { topic: anchor.topic }),
    answer: anchor.answer,
  };
}

describe.skipIf(!RUN)("production-evaluate anchors (real API)", () => {
  test("no anchor is a draft proposal", () => {
    const drafts = PRODUCTION_ANCHORS.filter((a) => a.gradedBy === "claude-proposal");
    expect(drafts.map((a) => a.id)).toEqual([]);
    expect(API_KEY || EVAL_API_URL, "Set ANTHROPIC_API_KEY or EVAL_API_URL").not.toBe("");
  });

  test("test anchors are graded within 1 point, mean gap under 0.5 per criterion", async () => {
    const cards = await itemCards();
    const anchors = selected(
      PRODUCTION_ANCHORS.filter((a) => a.use === "test" && a.gradedBy !== "claude-proposal"),
    );
    const outputs = await Promise.all(
      anchors.map((anchor) => {
        const request = requestFor(anchor, cards);
        return grade(anchor.id, request, buildProductionEvaluatePrompt(request));
      }),
    );
    await checkGrades({
      promptId: PRODUCTION_EVALUATE_ID,
      promptDir: "production-evaluate",
      anchors,
      outputs,
    });
  }, 180_000);
});

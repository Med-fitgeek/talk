// Anchor test of repartie-evaluate (see harness.ts for how to run it).
import { resolve } from "node:path";

import { loadCorpus, validatedEntries } from "@talk/corpus";
import {
  ANCHORS,
  type Anchor,
  REPARTIE_EVALUATE_ID,
  buildRepartieEvaluatePrompt,
} from "@talk/prompts";
import {
  type FigureItemCard,
  type FlashDrillEvaluateRequest,
  type TechniqueCard,
  productionItemCard,
} from "@talk/shared";
import { describe, expect, test } from "vitest";

import { API_KEY, EVAL_API_URL, RUN, checkGrades, grade, selected } from "./harness.ts";

async function techniqueCards(): Promise<(TechniqueCard & { level: number })[]> {
  const corpus = await loadCorpus(resolve(import.meta.dirname, "../../../../content"));
  return validatedEntries(corpus).flatMap((entry) =>
    entry.kind === "technique"
      ? [
          {
            level: entry.level,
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

async function figureCards(): Promise<Map<string, FigureItemCard>> {
  const corpus = await loadCorpus(resolve(import.meta.dirname, "../../../../content"));
  return new Map(
    validatedEntries(corpus).flatMap((entry) => {
      if (entry.kind !== "figure") return [];
      const card = productionItemCard(entry);
      return card.kind === "figure" ? [[entry.id, card] as const] : [];
    }),
  );
}

function requestFor(
  anchor: Anchor,
  cards: (TechniqueCard & { level: number })[],
  figures: Map<string, FigureItemCard>,
): FlashDrillEvaluateRequest {
  const figure = anchor.imposedFigureId ? figures.get(anchor.imposedFigureId) : undefined;
  if (anchor.imposedFigureId && !figure) throw new Error(`${anchor.imposedFigureId} is missing`);
  // The cards of level 1, plus the imposed one of a higher level, as the app sends them.
  const techniques = cards
    .filter((card) => card.level === 1 || card.id === anchor.imposedTechniqueId)
    .map(({ level: _level, ...card }) => card);
  return {
    ...(figure ? { imposedFigure: figure } : {}),
    exerciseType: "flash-drill",
    rubricVersion: "repartie-v1",
    scenario: anchor.scenario,
    techniques,
    imposedTechniqueId: anchor.imposedTechniqueId,
    timeLimitSeconds: anchor.untimed ? null : 20,
    answerMode: anchor.spoken ? "voice" : "text",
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
    const [cards, figures] = await Promise.all([techniqueCards(), figureCards()]);
    const anchors = selected(
      ANCHORS.filter((a) => a.use === "test" && a.gradedBy !== "claude-proposal"),
    );
    const outputs = await Promise.all(
      anchors.map((anchor) => {
        const request = requestFor(anchor, cards, figures);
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

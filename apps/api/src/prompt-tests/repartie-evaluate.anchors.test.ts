// Anchor test of repartie-evaluate (specs/docs/prompts.md, "Tests"). Calls the real API, so it
// runs only on demand: RUN_PROMPT_TESTS=1 ANTHROPIC_API_KEY=... pnpm test:prompts
// Same client, model and request shape as the Worker, so a green run means what ships.
import { resolve } from "node:path";

import { loadCorpus, validatedEntries } from "@talk/corpus";
import { ANCHORS, type Anchor, buildEvaluatePrompt } from "@talk/prompts";
import type { EvaluateRequest, RepartieEvaluation, TechniqueCard } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { anthropicLlmClient } from "../llm.ts";

const RUN = process.env["RUN_PROMPT_TESTS"] === "1";
const API_KEY = process.env["ANTHROPIC_API_KEY"] ?? "";
// Same values as wrangler.jsonc.
const MODEL = "claude-sonnet-5-5";
const FALLBACK_MODEL = "claude-sonnet-5";
const MAX_GAP = 1;
const MAX_MEAN_GAP = 0.5;

type Key = keyof Anchor["grades"];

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

async function grade(anchor: Anchor, techniques: TechniqueCard[]): Promise<RepartieEvaluation> {
  const request: EvaluateRequest = {
    exerciseType: "flash-drill",
    rubricVersion: "repartie-v1",
    scenario: anchor.scenario,
    techniques,
    imposedTechniqueId: anchor.imposedTechniqueId,
    timeLimitSeconds: 20,
    answer: anchor.answer,
    metrics: { latencyMs: null, wordsPerMinute: null },
  };
  const prompt = buildEvaluatePrompt(request);
  let text = "";
  for await (const event of anthropicLlmClient(API_KEY).stream(prompt, {
    model: MODEL,
    fallbackModel: FALLBACK_MODEL,
  })) {
    if (event.type === "text") text += event.text;
  }
  const output = prompt.normalize(prompt.outputSchema.parse(JSON.parse(text)));
  expect(prompt.check(output), anchor.id).toEqual([]);
  return output;
}

describe.skipIf(!RUN)("repartie-evaluate anchors (real API)", () => {
  test("every anchor is graded by the user", () => {
    const drafts = ANCHORS.filter((a) => a.gradedBy !== "user").map((a) => a.id);
    expect(
      drafts,
      "Confirm these grades in packages/prompts/src/repartie-evaluate/anchors.ts",
    ).toEqual([]);
    expect(API_KEY, "Set ANTHROPIC_API_KEY").not.toBe("");
  });

  test("test anchors are graded within 1 point, mean gap under 0.5 per criterion", async () => {
    const techniques = await levelOneTechniques();
    const anchors = ANCHORS.filter((a) => a.use === "test" && a.gradedBy === "user");
    const outputs = await Promise.all(anchors.map((anchor) => grade(anchor, techniques)));

    const gaps = new Map<Key, number[]>();
    const rows: string[] = [];
    anchors.forEach((anchor, i) => {
      const output = outputs[i];
      if (!output) return;
      for (const [key, expected] of Object.entries(anchor.grades) as [Key, number][]) {
        const actual = output.criteria[key]?.score ?? Number.NaN;
        const gap = Math.abs(actual - expected);
        gaps.set(key, [...(gaps.get(key) ?? []), gap]);
        rows.push(`${anchor.id} ${key}: expected ${String(expected)}, got ${String(actual)}`);
        expect.soft(gap, `${anchor.id} ${key}`).toBeLessThanOrEqual(MAX_GAP);
      }
    });
    for (const [key, list] of gaps) {
      const mean = list.reduce((a, b) => a + b, 0) / list.length;
      rows.push(`mean gap ${key}: ${mean.toFixed(2)}`);
      expect.soft(mean, `mean gap ${key}`).toBeLessThan(MAX_MEAN_GAP);
    }
    console.log(rows.join("\n"));
  }, 180_000);
});

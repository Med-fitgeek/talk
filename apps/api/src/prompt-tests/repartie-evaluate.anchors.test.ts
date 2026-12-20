// Anchor test of repartie-evaluate (specs/docs/prompts.md, "Tests"). Calls the real API, so it
// runs only on demand, in one of two ways:
// - through a deployed Worker, which holds the key: EVAL_API_URL=... EVAL_APP_TOKEN=... pnpm test:prompts
// - directly with a local key: ANTHROPIC_API_KEY=... pnpm test:prompts
// Both use the same prompt, model, validation and normalisation as production.
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { loadCorpus, validatedEntries } from "@talk/corpus";
import { ANCHORS, type Anchor, buildEvaluatePrompt } from "@talk/prompts";
import {
  EvaluateDone,
  type EvaluateRequest,
  type RepartieEvaluation,
  type TechniqueCard,
} from "@talk/shared";
import { describe, expect, test } from "vitest";

import { anthropicLlmClient } from "../llm.ts";

const RUN = process.env["RUN_PROMPT_TESTS"] === "1";
const API_KEY = process.env["ANTHROPIC_API_KEY"] ?? "";
const EVAL_API_URL = process.env["EVAL_API_URL"] ?? "";
const EVAL_APP_TOKEN = process.env["EVAL_APP_TOKEN"] ?? "";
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
  if (EVAL_API_URL) return gradeThroughWorker(request);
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

/** POST /evaluate on a deployed Worker and return the validated evaluation of its "done" event. */
async function gradeThroughWorker(request: EvaluateRequest): Promise<RepartieEvaluation> {
  const res = await fetch(`${EVAL_API_URL}/evaluate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${EVAL_APP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  const body = await res.text();
  expect(res.status, body.slice(0, 200)).toBe(200);
  const events = body.split("\n\n").map((block) => ({
    event: /^event: (.*)$/m.exec(block)?.[1],
    data: /^data: (.*)$/m.exec(block)?.[1] ?? "null",
  }));
  const done = events.find((e) => e.event === "done");
  expect(done, `no done event: ${events.map((e) => e.event ?? "").join(", ")}`).toBeDefined();
  return EvaluateDone.parse(JSON.parse(done?.data ?? "null")).evaluation;
}

describe.skipIf(!RUN)("repartie-evaluate anchors (real API)", () => {
  test("every anchor is graded by the user", () => {
    const drafts = ANCHORS.filter((a) => a.gradedBy !== "user").map((a) => a.id);
    expect(
      drafts,
      "Confirm these grades in packages/prompts/src/repartie-evaluate/anchors.ts",
    ).toEqual([]);
    expect(API_KEY || EVAL_API_URL, "Set ANTHROPIC_API_KEY or EVAL_API_URL").not.toBe("");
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
    // Vitest hides the output of passing tests, so the report also goes to a file.
    const report = rows.join("\n");
    console.log(report);
    await writeFile(resolve(import.meta.dirname, "../../prompt-test-report.txt"), `${report}\n`);
  }, 180_000);
});

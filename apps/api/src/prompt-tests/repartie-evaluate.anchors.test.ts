// Anchor test of repartie-evaluate (specs/docs/prompts.md, "Tests"). Calls the real API, so it
// runs only on demand, in one of two ways:
// - through a deployed Worker, which holds the key: EVAL_API_URL=... EVAL_APP_TOKEN=... pnpm test:prompts
// - directly with a local key: ANTHROPIC_API_KEY=... pnpm test:prompts
// Both use the same prompt, model, validation and normalisation as production.
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { loadCorpus, validatedEntries } from "@talk/corpus";
import { ANCHORS, type Anchor, REPARTIE_EVALUATE_ID, buildEvaluatePrompt } from "@talk/prompts";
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

interface Graded {
  evaluation: RepartieEvaluation;
  /** Model that answered, as the Worker reports it; the requested model on the direct route. */
  model: string;
}

async function grade(anchor: Anchor, techniques: TechniqueCard[]): Promise<Graded> {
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
  return { evaluation: output, model: MODEL };
}

/** POST /evaluate on a deployed Worker and return the validated evaluation of its "done" event. */
async function gradeThroughWorker(request: EvaluateRequest): Promise<Graded> {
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
  const { evaluation, model } = EvaluateDone.parse(JSON.parse(done?.data ?? "null"));
  return { evaluation, model };
}

interface Row {
  anchorId: string;
  criterion: Key;
  expected: number;
  actual: number;
}

/** The versioned summary of one real run, committed next to the prompt. */
function formatReport(rows: Row[], means: Map<Key, number>, models: string[]): string {
  const outOfTolerance = rows.filter((r) => !(Math.abs(r.actual - r.expected) <= MAX_GAP));
  return [
    `# Anchor test report: ${REPARTIE_EVALUATE_ID}`,
    "",
    `- Date: ${new Date().toISOString()}`,
    `- Route: ${EVAL_API_URL ? "deployed Worker" : "direct API call"}`,
    `- Model: ${[...new Set(models)].join(", ")}`,
    `- Test anchors: ${String(new Set(rows.map((r) => r.anchorId)).size)}`,
    `- Tolerance: every grade within ${String(MAX_GAP)} point, mean gap under ${String(MAX_MEAN_GAP)} per criterion`,
    "",
    "## Mean gap per criterion",
    "",
    "| Criterion | Mean gap |",
    "|---|---|",
    ...[...means].map(([key, mean]) => `| ${key} | ${mean.toFixed(2)} |`),
    "",
    "## Grades out of tolerance",
    "",
    ...(outOfTolerance.length === 0
      ? ["None."]
      : outOfTolerance.map(
          (r) =>
            `- ${r.anchorId} ${r.criterion}: expected ${String(r.expected)}, got ${String(r.actual)}`,
        )),
    "",
    "## All grades",
    "",
    "| Anchor | Criterion | Expected | Got |",
    "|---|---|---|---|",
    ...rows.map(
      (r) => `| ${r.anchorId} | ${r.criterion} | ${String(r.expected)} | ${String(r.actual)} |`,
    ),
    "",
  ].join("\n");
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
    const anchors = ANCHORS.filter((a) => a.use === "test" && a.gradedBy !== "claude-proposal");
    const outputs = await Promise.all(anchors.map((anchor) => grade(anchor, techniques)));

    const gaps = new Map<Key, number[]>();
    const rows: Row[] = [];
    anchors.forEach((anchor, i) => {
      const output = outputs[i]?.evaluation;
      if (!output) return;
      for (const [key, expected] of Object.entries(anchor.grades) as [Key, number][]) {
        const actual = output.criteria[key]?.score ?? Number.NaN;
        const gap = Math.abs(actual - expected);
        gaps.set(key, [...(gaps.get(key) ?? []), gap]);
        rows.push({ anchorId: anchor.id, criterion: key, expected, actual });
        expect.soft(gap, `${anchor.id} ${key}`).toBeLessThanOrEqual(MAX_GAP);
      }
    });
    const means = new Map<Key, number>();
    for (const [key, list] of gaps) {
      const mean = list.reduce((a, b) => a + b, 0) / list.length;
      means.set(key, mean);
      expect.soft(mean, `mean gap ${key}`).toBeLessThan(MAX_MEAN_GAP);
    }
    // Every real run leaves a versioned summary, committed with the prompt (one file per version).
    const report = formatReport(
      rows,
      means,
      outputs.map((o) => o.model),
    );
    console.log(report);
    const dir = resolve(
      import.meta.dirname,
      "../../../../packages/prompts/src/repartie-evaluate/reports",
    );
    await mkdir(dir, { recursive: true });
    await writeFile(resolve(dir, `${REPARTIE_EVALUATE_ID}.md`), report);
  }, 180_000);
});

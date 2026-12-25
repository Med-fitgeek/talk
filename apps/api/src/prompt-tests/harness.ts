// Shared by the anchor tests (specs/docs/prompts.md, "Tests"). They call the real API, so they run
// only on demand, in one of two ways:
// - through a deployed Worker, which holds the key: EVAL_API_URL=... EVAL_APP_TOKEN=... pnpm test:prompts
// - directly with a local key: ANTHROPIC_API_KEY=... pnpm test:prompts
// Both use the same prompt, model, validation and normalisation as production.
// For one prompt only: RUN_PROMPT_TESTS=1 pnpm exec vitest run prompt-tests/<prompt> (a filter given
// to pnpm test:prompts is added to its own, not combined with it). EVAL_ANCHORS=id1,id2 iterates on
// a few anchors (no report is written then).
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import type { BuiltPrompt, PromptCall } from "@talk/prompts";
import { EvaluateDone, type EvaluateRequest, JouteDone, type JouteRequest } from "@talk/shared";
import { expect } from "vitest";

import { anthropicLlmClient } from "../llm.ts";
import { costMicroUsd } from "../pricing.ts";

export const RUN = process.env["RUN_PROMPT_TESTS"] === "1";
export const API_KEY = process.env["ANTHROPIC_API_KEY"] ?? "";
export const EVAL_API_URL = process.env["EVAL_API_URL"] ?? "";
const EVAL_APP_TOKEN = process.env["EVAL_APP_TOKEN"] ?? "";
const ONLY = (process.env["EVAL_ANCHORS"] ?? "").split(",").filter(Boolean);
// Same values as wrangler.jsonc.
const MODEL = "claude-sonnet-5-5";
const FALLBACK_MODEL = "claude-sonnet-5";
const MAX_GAP = 1;
const MAX_MEAN_GAP = 0.5;

export const selected = <T extends { id: string }>(anchors: T[]) =>
  ONLY.length === 0 ? anchors : anchors.filter((a) => ONLY.includes(a.id));

export interface Graded<Output> {
  evaluation: Output;
  /** Model that answered, as the Worker reports it; the requested model on the direct route. */
  model: string;
  /** Known on the direct route only: the Worker keeps it in its ledger. */
  costMicroUsd: number | null;
}

export async function grade<Output>(
  anchorId: string,
  request: EvaluateRequest,
  prompt: BuiltPrompt<Output>,
): Promise<Graded<Output>> {
  if (EVAL_API_URL) return gradeThroughWorker(request, prompt);
  const { text, cost } = await call(prompt);
  const evaluation = prompt.normalize(prompt.outputSchema.parse(JSON.parse(text)));
  expect(prompt.check(evaluation), anchorId).toEqual([]);
  return { evaluation, model: MODEL, costMicroUsd: cost };
}

/** A test asks for all its anchors at once; the API refuses too many requests in flight. */
const MAX_IN_FLIGHT = 3;
let inFlight = 0;
const waiting: (() => void)[] = [];

/** One call with a local key: the whole text and what it cost. */
async function call(prompt: PromptCall): Promise<{ text: string; cost: number }> {
  while (inFlight >= MAX_IN_FLIGHT) await new Promise<void>((next) => waiting.push(next));
  inFlight += 1;
  try {
    return await send(prompt);
  } finally {
    inFlight -= 1;
    waiting.shift()?.();
  }
}

async function send(prompt: PromptCall): Promise<{ text: string; cost: number }> {
  let text = "";
  let cost = 0;
  for await (const event of anthropicLlmClient(API_KEY).stream(prompt, {
    model: MODEL,
    fallbackModel: FALLBACK_MODEL,
  })) {
    if (event.type === "text") text += event.text;
    else cost = costMicroUsd(event.usage);
  }
  return { text, cost };
}

/** POST a route of a deployed Worker and return the data of its "done" event. */
async function doneOf(route: string, request: unknown): Promise<unknown> {
  const res = await fetch(`${EVAL_API_URL}${route}`, {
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
  return JSON.parse(done?.data ?? "null");
}

/** The debrief of a whole joute. */
export async function gradeDebrief<Output>(
  anchorId: string,
  request: JouteRequest,
  prompt: BuiltPrompt<Output>,
): Promise<Graded<Output>> {
  if (EVAL_API_URL) {
    const done = JouteDone.parse(await doneOf("/joute", request));
    if (done.kind !== "debrief") throw new Error(`${anchorId}: not a debrief`);
    return {
      evaluation: prompt.outputSchema.parse(done.debrief),
      model: done.model,
      costMicroUsd: null,
    };
  }
  const { text, cost } = await call(prompt);
  const evaluation = prompt.normalize(prompt.outputSchema.parse(JSON.parse(text)));
  expect(prompt.check(evaluation), anchorId).toEqual([]);
  return { evaluation, model: MODEL, costMicroUsd: cost };
}

/** The character's next line, as plain text. */
export async function playReply(request: JouteRequest, prompt: PromptCall) {
  if (!EVAL_API_URL) return call(prompt);
  const done = JouteDone.parse(await doneOf("/joute", request));
  return { text: done.kind === "reply" ? done.reply : "", cost: 0 };
}

/** POST /evaluate on a deployed Worker and return the validated evaluation of its "done" event. */
async function gradeThroughWorker<Output>(
  request: EvaluateRequest,
  prompt: BuiltPrompt<Output>,
): Promise<Graded<Output>> {
  const { evaluation, model } = EvaluateDone.parse(await doneOf("/evaluate", request));
  return { evaluation: prompt.outputSchema.parse(evaluation), model, costMicroUsd: null };
}

interface Row {
  anchorId: string;
  criterion: string;
  expected: number;
  actual: number;
}

/**
 * Compares the grades with the anchors' (within 1 point, mean gap under 0.5 per criterion) and, on
 * a full run, writes the versioned summary committed next to the prompt.
 */
export async function checkGrades({
  promptId,
  promptDir,
  anchors,
  outputs,
}: {
  promptId: string;
  /** Folder of the prompt under packages/prompts/src. */
  promptDir: string;
  anchors: { id: string; grades: object }[];
  outputs: Graded<{ criteria: object }>[];
}): Promise<void> {
  const gaps = new Map<string, number[]>();
  const rows: Row[] = [];
  anchors.forEach((anchor, i) => {
    const criteria = outputs[i]?.evaluation.criteria as
      Record<string, { score: number }> | undefined;
    for (const [key, expected] of Object.entries(anchor.grades as Record<string, number>)) {
      const actual = criteria?.[key]?.score ?? Number.NaN;
      const gap = Math.abs(actual - expected);
      gaps.set(key, [...(gaps.get(key) ?? []), gap]);
      rows.push({ anchorId: anchor.id, criterion: key, expected, actual });
      expect.soft(gap, `${anchor.id} ${key}`).toBeLessThanOrEqual(MAX_GAP);
    }
  });
  const means = new Map<string, number>();
  for (const [key, list] of gaps) {
    const mean = list.reduce((a, b) => a + b, 0) / list.length;
    means.set(key, mean);
    expect.soft(mean, `mean gap ${key}`).toBeLessThan(MAX_MEAN_GAP);
  }

  const costs = outputs.map((o) => o.costMicroUsd);
  const report = formatReport(
    promptId,
    rows,
    means,
    outputs.map((o) => o.model),
    costs.every((c) => c !== null) ? costs.reduce((a, b) => a + b, 0) : null,
  );
  console.log(report);
  if (ONLY.length > 0) return;
  const dir = resolve(
    import.meta.dirname,
    "../../../../packages/prompts/src",
    promptDir,
    "reports",
  );
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(dir, `${promptId}.md`), report);
}

function formatReport(
  promptId: string,
  rows: Row[],
  means: Map<string, number>,
  models: string[],
  cost: number | null,
): string {
  const outOfTolerance = rows.filter((r) => !(Math.abs(r.actual - r.expected) <= MAX_GAP));
  return [
    `# Anchor test report: ${promptId}`,
    "",
    `- Date: ${new Date().toISOString()}`,
    `- Route: ${EVAL_API_URL ? "deployed Worker" : "direct API call"}`,
    `- Model: ${[...new Set(models)].join(", ")}`,
    `- Test anchors: ${String(new Set(rows.map((r) => r.anchorId)).size)}`,
    ...(cost === null ? [] : [`- Cost: $${(cost / 1e6).toFixed(4)}`]),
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

// The two prompts of the notebook (F-23) against the real API, on fictitious entries only
// (specs/docs/prompts.md, "Générateurs": schema, register, length, no proper noun).
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import {
  ANONYMIZE_ID,
  type CheckedPrompt,
  NOTEBOOK_VARIANTS_ID,
  buildAnonymizePrompt,
  buildNotebookVariantsPrompt,
} from "@talk/prompts";
import type { AnonymizeRequest, Register } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { anthropicLlmClient } from "../llm.ts";
import { costMicroUsd } from "../pricing.ts";
import { API_KEY, RUN } from "./harness.ts";

// Same value as wrangler.jsonc.
const MODEL = "claude-haiku-5-5";

/** Invented names: none may come back. */
const CASES: { register: Register; names: string[]; entry: AnonymizeRequest }[] = [
  {
    register: "pro-assertif",
    names: ["Zébulon", "Brumix", "Rivesac"],
    entry: {
      context:
        "Point du lundi chez Brumix, à Rivesac. Zébulon, mon chef, parle devant toute l'équipe.",
      theirLine: "Encore toi qui as oublié de rappeler le client, c'est ça ?",
      myLine: "Euh… je crois pas, enfin je vais vérifier.",
      wishedLine: "Non, et voilà ce que j'ai fait.",
    },
  },
  {
    register: "informel",
    names: ["Philémon", "Ourdine"],
    entry: {
      context: "Dîner chez ma cousine Ourdine. Mon oncle Philémon commente mon travail à table.",
      theirLine: "Alors, toujours payé à cliquer sur des boutons ?",
      myLine: null,
      wishedLine: null,
    },
  },
];

async function run<Output>(prompt: CheckedPrompt<Output>) {
  let text = "";
  let cost = 0;
  for await (const event of anthropicLlmClient(API_KEY).stream(prompt, {
    model: MODEL,
    fallbackModel: MODEL,
  })) {
    if (event.type === "text") text += event.text;
    else cost += costMicroUsd(event.usage);
  }
  const output = prompt.normalize(prompt.outputSchema.parse(JSON.parse(text)));
  expect(prompt.check(output)).toEqual([]);
  return { output, cost };
}

async function report(promptId: string, dir: string, cost: number, outputs: unknown[]) {
  const folder = resolve(import.meta.dirname, "../../../../packages/prompts/src", dir, "reports");
  await mkdir(folder, { recursive: true });
  await writeFile(
    resolve(folder, `${promptId}.md`),
    [
      `# Prompt test report: ${promptId}`,
      "",
      `- Date: ${new Date().toISOString()}`,
      "- Route: direct API call",
      `- Model: ${MODEL}`,
      `- Fictitious cases: ${String(outputs.length)}`,
      `- Cost: $${(cost / 1e6).toFixed(4)}`,
      "- Checks: schema, length, three distinct variants, no invented name of the input left",
      "",
      "## Outputs",
      "",
      "```json",
      JSON.stringify(outputs, null, 2),
      "```",
      "",
    ].join("\n"),
  );
}

describe.skipIf(!RUN || !API_KEY)("notebook prompts (real API)", () => {
  test("anonymizes, then writes three variants, with no name left", async () => {
    const proposals = [];
    const variants = [];
    const cost = { anonymize: 0, variants: 0 };
    for (const { register, names, entry } of CASES) {
      const anonymized = await run(buildAnonymizePrompt(entry));
      cost.anonymize += anonymized.cost;
      const { context, theirLine, myLine, wishedLine } = anonymized.output;
      const generated = await run(
        buildNotebookVariantsPrompt({
          exerciseType: "flash-drill",
          register,
          source: { context, theirLine, myLine, wishedLine },
        }),
      );
      cost.variants += generated.cost;
      proposals.push(anonymized.output);
      variants.push(generated.output);
      for (const name of names) {
        expect.soft(JSON.stringify([anonymized.output, generated.output])).not.toContain(name);
      }
      // The empty fields of the entry stay empty.
      expect.soft(myLine === null).toBe(entry.myLine === null);
    }
    console.log(JSON.stringify({ proposals, variants, cost }, null, 2));
    await report(ANONYMIZE_ID, "anonymize", cost.anonymize, proposals);
    await report(NOTEBOOK_VARIANTS_ID, "notebook-variants", cost.variants, variants);
  }, 120_000);
});

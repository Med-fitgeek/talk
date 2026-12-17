import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { expect, test } from "vitest";

import { RUBRIC } from "./rubric.ts";

const SPEC = resolve(import.meta.dirname, "../../../../specs/docs/rubrics/repartie.md");

/** Level descriptions of each table in the spec, keyed by the heading above it. */
async function specTables(): Promise<Map<string, string[]>> {
  const tables = new Map<string, string[]>();
  let heading = "";
  for (const line of (await readFile(SPEC, "utf8")).split("\n")) {
    if (line.startsWith("#")) heading = line.replace(/^#+\s*/, "");
    const row = /^\|\s*([0-3])\s*\|\s*(.+?)\s*\|$/.exec(line);
    if (row?.[2]) tables.set(heading, [...(tables.get(heading) ?? []), row[2]]);
  }
  return tables;
}

test("the rubric in the prompt matches specs/docs/rubrics/repartie.md word for word", async () => {
  const tables = await specTables();
  const fromSpec = {
    pertinence: tables.get("1. Pertinence"),
    ton: tables.get("3. Ton"),
    concision: tables.get("4. Concision"),
    effet: tables.get("5. Effet"),
    technique: tables.get("Critère conditionnel : Technique"),
  };
  for (const criterion of RUBRIC) {
    expect(criterion.levels, criterion.key).toEqual(fromSpec[criterion.key]);
  }
});

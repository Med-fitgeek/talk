import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { expect, test } from "vitest";

import { STRUCTURATION_RUBRIC } from "./rubric.ts";

const SPEC = resolve(import.meta.dirname, "../../../../specs/docs/rubrics/structuration.md");

test("the rubric in the prompt matches specs/docs/rubrics/structuration.md word for word", async () => {
  const tables = new Map<string, string[]>();
  let heading = "";
  for (const line of (await readFile(SPEC, "utf8")).split("\n")) {
    if (line.startsWith("#")) heading = line.replace(/^#+\s*/, "");
    const row = /^\|\s*([0-3])\s*\|\s*(.+?)\s*\|$/.exec(line);
    if (row?.[2]) tables.set(heading, [...(tables.get(heading) ?? []), row[2]]);
  }
  for (const [index, criterion] of STRUCTURATION_RUBRIC.entries()) {
    expect(criterion.levels, criterion.key).toEqual(
      tables.get(`${String(index + 1)}. ${criterion.title}`),
    );
  }
});

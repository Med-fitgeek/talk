// pnpm disputes:draft <export.json> — prints draft anchors (docs/disputes.md).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { DisputeExport } from "@talk/shared";

import { draftAnchors } from "./dispute-draft.ts";
import { loadCorpus, validatedEntries } from "./load.ts";

const path = process.argv[2];
if (!path) {
  console.error("Usage: pnpm disputes:draft <export.json>");
  process.exit(1);
}
// pnpm runs the script at the root: relative paths are read from where it was typed.
const from = process.env["INIT_CWD"] ?? process.cwd();
const parsed = DisputeExport.safeParse(JSON.parse(readFileSync(resolve(from, path), "utf8")));
if (!parsed.success) {
  console.error("This file is not an export of disputed evaluations.");
  process.exit(1);
}
const corpus = await loadCorpus(resolve(import.meta.dirname, "../../../content"));
console.log(JSON.stringify(draftAnchors(parsed.data, validatedEntries(corpus)), null, 2));

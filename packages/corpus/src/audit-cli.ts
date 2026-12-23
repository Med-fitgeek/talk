// pnpm content:audit <YYYY-MM-DD> [--kind <kind>] [--test-items] [--seed <n>] [--force] [--content <dir>]
// Draws the audit sample of the batch validated by agents on that day and writes the sheet the
// user fills in to content/reviews/<date>[-<kind>]-audit.md (TC.5, specs/docs/content-validation.md).
import { access, mkdir, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

import { ANCHORS, PRODUCTION_ANCHORS, STRUCTURATION_ANCHORS } from "@talk/prompts";
import { CONTENT_KINDS } from "@talk/shared";

import { buildAudit } from "./audit.ts";
import { REVIEWS_DIR } from "./load.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    seed: { type: "string" },
    kind: { type: "string" },
    "test-items": { type: "boolean", default: false },
    force: { type: "boolean", default: false },
    // Another corpus folder, e.g. a test batch; the sheet goes to its reviews/ folder.
    content: { type: "string" },
  },
});
const date = positionals[0] ?? "";
const kind = CONTENT_KINDS.find((k) => k === values.kind);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (values.kind !== undefined && kind === undefined)) {
  console.error(
    "Usage: pnpm content:audit <YYYY-MM-DD> [--kind <kind>] [--test-items] [--seed <n>] [--force] [--content <dir>]",
  );
  process.exit(2);
}
// Without --seed, the date itself: the same batch always gives the same sample.
const seed = values.seed === undefined ? Number(date.replaceAll("-", "")) : Number(values.seed);

const root = resolve(import.meta.dirname, "../../..");
const contentDir = values.content === undefined ? join(root, "content") : resolve(values.content);
const audit = await buildAudit({
  contentDir,
  date,
  seed,
  ...(kind === undefined ? {} : { kind }),
  testItems: values["test-items"],
  anchors: [
    ...ANCHORS.map((a) => ({ ...a, prompt: "repartie-evaluate" })),
    ...PRODUCTION_ANCHORS.map((a) => ({ ...a, prompt: "production-evaluate" })),
    ...STRUCTURATION_ANCHORS.map((a) => ({ ...a, prompt: "structuration-evaluate" })),
  ],
});
if (audit.sheet === "") {
  console.log(`Nothing validated by agents on ${date}: no audit to do.`);
  process.exit(0);
}
const out = join(
  contentDir,
  REVIEWS_DIR,
  `${date}${kind === undefined ? "" : `-${kind}`}${values["test-items"] ? "-versions-de-test" : ""}-audit.md`,
);
const exists = await access(out).then(
  () => true,
  () => false,
);
if (exists && !values.force) {
  console.error(
    `${relative(root, out)} already exists (it may be filled in). Use --force to redraw it.`,
  );
  process.exit(1);
}
await mkdir(join(contentDir, REVIEWS_DIR), { recursive: true });
await writeFile(out, audit.sheet);
console.log(
  `Audit sheet: ${relative(root, out)} (items ${String(audit.items.sample.length)}/${String(audit.items.total)}, anchors ${String(audit.anchors.sample.length)}/${String(audit.anchors.total)}).`,
);

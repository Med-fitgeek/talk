// pnpm validate:content — checks content/ and exits 1 on any problem (pre-commit hook, CI).
import { resolve } from "node:path";

import { formatErrors, loadCorpus, validatedEntries } from "./load.ts";

const contentDir = resolve(process.argv[2] ?? resolve(import.meta.dirname, "../../../content"));
const corpus = await loadCorpus(contentDir);

if (corpus.errors.length > 0) {
  console.error(
    `Invalid corpus (${String(corpus.errors.length)} problems):\n${formatErrors(corpus.errors)}`,
  );
  process.exit(1);
}
console.log(
  `Corpus OK: ${String(corpus.entries.length)} items, ${String(validatedEntries(corpus).length)} validated.`,
);

// pnpm review:score <report.md> [kind] — scores a review-content report against the reviewer test set
// (TC.3). `from=<n>` in place of the kind scores the cases numbered n and above. Exits 1 when the reviewer misses the section 5 thresholds.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { type KeyEntry, parseVerdicts, scoreReview } from "./review-score.ts";

const reportPath = process.argv[2];
if (!reportPath) {
  console.error("Usage: pnpm review:score <report.md> [kind]");
  process.exit(2);
}
const keyPath = resolve(import.meta.dirname, "../review-test/answer-key.json");
const kind = process.argv[3];
const all = JSON.parse(await readFile(keyPath, "utf8")) as KeyEntry[];
const from = /^from=(\d+)$/.exec(kind ?? "")?.[1];
const key = all.filter((entry) => {
  if (from !== undefined) return Number(entry.id.split("cas-")[1]) >= Number(from);
  return kind === undefined || entry.id.startsWith(`${kind}.`);
});
if (key.length === 0) {
  console.error(`No test case for kind "${kind ?? ""}"`);
  process.exit(2);
}
const score = scoreReview(key, parseVerdicts(await readFile(resolve(reportPath), "utf8")));

const percent = (rate: number) => `${(rate * 100).toFixed(0)} %`;
console.log(
  [
    `Detection: ${String(score.detected)}/${String(score.trapped)} (${percent(score.detectionRate)}, needs 90 %)`,
    `False refusals: ${String(score.falseRefusals.length)} (${percent(score.falseRefusalRate)}, at most 10 %)`,
    ...Object.entries(score.byErrorType).map(
      ([type, { detected, total }]) => `  ${type}: ${String(detected)}/${String(total)}`,
    ),
    ...score.misses.map((m) => `Missed: ${m.id} (${m.errorType ?? "?"})`),
    ...score.falseRefusals.map((id) => `Refused although correct: ${id}`),
    ...score.missing.map((id) => `No verdict: ${id}`),
    score.pass ? "PASS" : "FAIL",
  ].join("\n"),
);
process.exit(score.pass ? 0 : 1);

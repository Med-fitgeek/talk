// pnpm grading:agreement <grader-a.json> <grader-b.json> <report.md> [structuration-evaluate]
// Agreement check of the grade-anchors skill (specs/docs/content-validation.md, section 5): the two
// blind graders' merged grades against the user's grades in the prompt's anchors.ts
// (repartie-evaluate unless named).
// Grader files: { "<anchor id>": { "<criterion>": { "score": n, "justification": "..." } } }.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { ANCHORS } from "../repartie-evaluate/anchors.ts";
import { STRUCTURATION_ANCHORS } from "../structuration-evaluate/anchors.ts";
import { STRUCTURATION_RUBRIC } from "../structuration-evaluate/rubric.ts";
import {
  CRITERIA as REPARTIE_CRITERIA,
  type GradedAnchor,
  agreementWithUser,
} from "./agreement.ts";

type GraderFile = Record<string, Partial<Record<string, { score: number; justification: string }>>>;

type Grades = Partial<Record<string, number>>;

const [pathA, pathB, reportPath, prompt = "repartie-evaluate"] = process.argv.slice(2);
const sets = {
  "repartie-evaluate": { anchors: ANCHORS, criteria: REPARTIE_CRITERIA },
  "structuration-evaluate": {
    anchors: STRUCTURATION_ANCHORS,
    criteria: STRUCTURATION_RUBRIC.map((c) => c.key),
  },
};
const set = sets[prompt as keyof typeof sets] as (typeof sets)[keyof typeof sets] | undefined;
if (!pathA || !pathB || !reportPath || !set) {
  console.error(
    "Usage: pnpm grading:agreement <grader-a.json> <grader-b.json> <report.md> [structuration-evaluate]",
  );
  process.exit(2);
}
const read = async (path: string) =>
  JSON.parse(await readFile(resolve(path), "utf8")) as GraderFile;
const [fileA, fileB] = await Promise.all([read(pathA), read(pathB)]);
const CRITERIA: readonly string[] = set.criteria;
const scores = (file: GraderFile, id: string): Grades =>
  Object.fromEntries(
    CRITERIA.flatMap((c) => {
      const score = file[id]?.[c]?.score;
      return score === undefined ? [] : [[c, score]];
    }),
  );

const reference = set.anchors.filter((a) => a.gradedBy === "user");
const anchors: GradedAnchor<string>[] = reference.map((a) => ({
  id: a.id,
  user: { ...a.grades },
  a: scores(fileA, a.id),
  b: scores(fileB, a.id),
}));
const result = agreementWithUser(anchors, CRITERIA);
const merged = new Map(result.merged.map((m) => [m.id, m.grades]));
const fmt = (g: Grades, c: string) => (g[c] === undefined ? "–" : String(g[c]));

const lines = [
  `# Agreement check: ${prompt} anchors, ${new Date().toISOString().slice(0, 10)}`,
  "",
  "Two blind graders (grade-anchors skill, Claude Code subagents, no API call) graded the anchors the user graded, without seeing those grades. Section 5 of specs/docs/content-validation.md.",
  "",
  `- Anchors: ${String(reference.length)}`,
  `- Criteria within 1 point of the user: ${String(result.withinOne)}/${String(result.compared)} (${(result.rate * 100).toFixed(1)} %, needs 90 %)`,
  `- Ton or Effet 2 points off or more: ${String(result.tonOrEffetOffByTwo)} (needs 0)`,
  `- Escalated anchors (graders 2 points apart, counted as misses): ${String(result.escalated.length)}`,
  `- Result: ${result.pass ? "PASS" : "FAIL"}`,
  "",
  "## Grades per anchor",
  "",
  "Each cell: user / grader A / grader B / merged.",
  "",
  `| Anchor | ${CRITERIA.join(" | ")} |`,
  `|---|${CRITERIA.map(() => "---").join("|")}|`,
  ...anchors.map(({ id, user, a, b }) => {
    const m = merged.get(id) ?? {};
    return `| ${id} | ${CRITERIA.map((c) => `${fmt(user, c)} / ${fmt(a, c)} / ${fmt(b, c)} / ${fmt(m, c)}`).join(" | ")} |`;
  }),
  "",
  "## 2 points off or more",
  "",
  ...(result.offByTwo.length === 0
    ? ["None."]
    : result.offByTwo.map(
        (o) => `- ${o.id} ${o.criterion}: user ${String(o.user)}, merged ${String(o.merged)}`,
      )),
  "",
  "## Escalated",
  "",
  ...(result.escalated.length === 0
    ? ["None."]
    : result.escalated.map((e) => `- ${e.id}: ${e.criteria.join(", ")}`)),
  "",
  "## Justifications where the merged grade differs from the user's",
  "",
  ...anchors.flatMap(({ id, user }) =>
    CRITERIA.flatMap((c) => {
      const m = merged.get(id)?.[c];
      const u = user[c];
      if (u === undefined || (m !== undefined && m === u)) return [];
      return [
        `- ${id} ${c} (user ${String(u)}): A ${fmt(scores(fileA, id), c)}, « ${fileA[id]?.[c]?.justification ?? ""} » ; B ${fmt(scores(fileB, id), c)}, « ${fileB[id]?.[c]?.justification ?? ""} »`,
      ];
    }),
  ),
  "",
];
await writeFile(resolve(reportPath), lines.join("\n"));
console.log(lines.slice(4, 9).join("\n"));
process.exit(result.pass ? 0 : 1);

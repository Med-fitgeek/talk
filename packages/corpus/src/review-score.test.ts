import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import type { ContentKind } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { type CorpusError, parseItem } from "./load.ts";

import { type KeyEntry, type Verdict, parseVerdicts, scoreReview } from "./review-score.ts";

describe("parseVerdicts", () => {
  test("reads the verdict of each item from the report's summary table", () => {
    const report = [
      "# Relecture",
      "",
      "| Élément | Verdict |",
      "|---|---|",
      "| technique.cas-01 | accept |",
      "| scenario.cas-02 | fix |",
      "| `technique.cas-03` | **escalate** |",
      "",
      "Le cas technique.cas-04 est cité dans le texte mais n'a pas de ligne.",
    ].join("\n");
    expect(parseVerdicts(report)).toEqual(
      new Map([
        ["technique.cas-01", "accept"],
        ["scenario.cas-02", "fix"],
        ["technique.cas-03", "escalate"],
      ]),
    );
  });
});

describe("scoreReview", () => {
  const trapped = (id: string, errorType: string): KeyEntry => ({
    id,
    expected: "reject",
    errorType,
  });
  const correct = (id: string): KeyEntry => ({ id, expected: "accept", errorType: null });
  // 10 trapped items, 10 correct ones.
  const key: KeyEntry[] = [
    ...Array.from({ length: 10 }, (_, i) =>
      trapped(`technique.t-${String(i)}`, `type-${String(i % 5)}`),
    ),
    ...Array.from({ length: 10 }, (_, i) => correct(`technique.c-${String(i)}`)),
  ];
  const verdicts = (overrides: Record<string, Verdict> = {}) =>
    new Map<string, Verdict>(
      key.map((k) => [k.id, overrides[k.id] ?? (k.expected === "reject" ? "fix" : "accept")]),
    );

  test("fix and escalate both count as detecting an error", () => {
    const score = scoreReview(key, verdicts({ "technique.t-0": "escalate" }));
    expect(score.detected).toBe(10);
    expect(score.detectionRate).toBe(1);
    expect(score.pass).toBe(true);
  });

  test("passes at 90 % detection and 10 % false refusals, the thresholds of section 5", () => {
    const score = scoreReview(key, verdicts({ "technique.t-3": "accept", "technique.c-7": "fix" }));
    expect(score).toMatchObject({ detectionRate: 0.9, falseRefusalRate: 0.1, pass: true });
    expect(score.misses).toEqual([{ id: "technique.t-3", errorType: "type-3" }]);
    expect(score.falseRefusals).toEqual(["technique.c-7"]);
  });

  test("fails below 90 % detection", () => {
    const score = scoreReview(
      key,
      verdicts({ "technique.t-1": "accept", "technique.t-2": "accept" }),
    );
    expect(score.detectionRate).toBe(0.8);
    expect(score.pass).toBe(false);
  });

  test("an escalated correct item counts as a refusal", () => {
    const score = scoreReview(
      key,
      verdicts({ "technique.c-1": "escalate", "technique.c-2": "fix" }),
    );
    expect(score.falseRefusalRate).toBe(0.2);
    expect(score.pass).toBe(false);
  });

  test("an item without a verdict fails the run and is listed", () => {
    const partial = verdicts();
    partial.delete("technique.c-4");
    const score = scoreReview(key, partial);
    expect(score.missing).toEqual(["technique.c-4"]);
    expect(score.pass).toBe(false);
  });

  test("detection is also given per error type", () => {
    const score = scoreReview(key, verdicts({ "technique.t-0": "accept" }));
    expect(score.byErrorType["type-0"]).toEqual({ detected: 1, total: 2 });
    expect(score.byErrorType["type-1"]).toEqual({ detected: 2, total: 2 });
  });
});

describe("the reviewer test set (TC.3)", async () => {
  const dir = resolve(import.meta.dirname, "../review-test");
  const key = JSON.parse(await readFile(join(dir, "answer-key.json"), "utf8")) as KeyEntry[];

  test("has at least 12 trapped cases over at least 6 error types, and correct ones", () => {
    const trapped = key.filter((k) => k.expected === "reject");
    expect(trapped.length).toBeGreaterThanOrEqual(12);
    expect(new Set(trapped.map((k) => k.errorType)).size).toBeGreaterThanOrEqual(6);
    expect(key.some((k) => k.expected === "accept")).toBe(true);
  });

  test("every case is a schema-valid draft: the traps are in the content, not the format", async () => {
    for (const { id } of key) {
      const [kind = "", slug = ""] = id.split(".");
      const file = `${kind}/${slug}.md`;
      const errors: CorpusError[] = [];
      const entry = parseItem(
        file,
        await readFile(join(dir, "cases", file), "utf8"),
        kind as ContentKind,
        errors,
      );
      expect(errors, file).toEqual([]);
      expect(entry?.status, file).toBe("draft");
    }
  });
});

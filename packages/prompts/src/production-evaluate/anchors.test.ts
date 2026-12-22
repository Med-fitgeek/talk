import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { PRODUCTION_ANCHORS } from "./anchors.ts";

const CONTENT = resolve(import.meta.dirname, "../../../../content");
const CRITERIA = ["exactitude", "naturel", "registre"] as const;

describe("anchors of production-evaluate", () => {
  test("are at least 15, with unique ids and in-range scores", () => {
    expect(PRODUCTION_ANCHORS.length).toBeGreaterThanOrEqual(15);
    expect(new Set(PRODUCTION_ANCHORS.map((a) => a.id)).size).toBe(PRODUCTION_ANCHORS.length);
    for (const anchor of PRODUCTION_ANCHORS) {
      for (const key of CRITERIA) expect([0, 1, 2, 3], anchor.id).toContain(anchor.grades[key]);
    }
  });

  test("calibration covers every level of every criterion (prompts.md rule 3)", () => {
    const calibration = PRODUCTION_ANCHORS.filter((a) => a.use === "calibration");
    for (const key of CRITERIA) {
      expect(new Set(calibration.map((a) => a.grades[key])), key).toEqual(new Set([0, 1, 2, 3]));
    }
  });

  test("cover figures: at least 8, every level, both uses (T2.4b)", () => {
    const figures = PRODUCTION_ANCHORS.filter((a) => a.item.kind === "figure");
    expect(figures.length).toBeGreaterThanOrEqual(8);
    expect(new Set(figures.map((a) => a.use))).toEqual(new Set(["calibration", "test"]));
    expect(new Set(figures.map((a) => a.grades.exactitude))).toEqual(new Set([0, 1, 2, 3]));
  });

  test("point to validated corpus items, with their name and definition and definition as written", async () => {
    for (const anchor of PRODUCTION_ANCHORS) {
      const [kind = "", slug = ""] = anchor.item.id.split(".");
      const file = await readFile(resolve(CONTENT, kind, `${slug}.md`), "utf8");
      expect(file, anchor.id).toContain("status: validated");
      expect(file, anchor.id).toContain(anchor.item.definition);
      const name = anchor.item.kind === "word" ? anchor.item.form : anchor.item.name;
      expect(file, anchor.id).toContain(name);
    }
  });
});

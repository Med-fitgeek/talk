import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { ANCHORS } from "./anchors.ts";

const CONTENT = resolve(import.meta.dirname, "../../../../content");

async function exists(path: string) {
  return readFile(path).then(
    () => true,
    () => false,
  );
}

describe("anchors of repartie-evaluate", () => {
  test("have unique ids and in-range scores, with technique graded only when imposed", () => {
    expect(new Set(ANCHORS.map((a) => a.id)).size).toBe(ANCHORS.length);
    for (const anchor of ANCHORS) {
      for (const score of Object.values(anchor.grades)) {
        expect([0, 1, 2, 3], anchor.id).toContain(score);
      }
      expect(anchor.grades.technique !== undefined, anchor.id).toBe(
        anchor.imposedTechniqueId !== null || anchor.imposedFigureId !== undefined,
      );
    }
  });

  test("calibration covers every level of Ton and Effet (prompts.md rule 3)", () => {
    const calibration = ANCHORS.filter((a) => a.use === "calibration");
    for (const key of ["ton", "effet"] as const) {
      expect(new Set(calibration.map((a) => a.grades[key])), key).toEqual(new Set([0, 1, 2, 3]));
    }
  });

  test("point to scenarios and techniques of the corpus", async () => {
    for (const anchor of ANCHORS) {
      if (anchor.imposedFigureId) {
        // A reply of a notion's path: its line belongs to the figure's lesson, not to a scenario.
        const figure = anchor.imposedFigureId.split(".")[1] ?? "";
        expect(anchor.scenario.id).toBe(`lesson.${figure}`);
        expect(await exists(resolve(CONTENT, "figure", `${figure}.md`)), figure).toBe(true);
      } else {
        const [kind, slug] = anchor.scenario.id.split(".");
        expect(
          await exists(resolve(CONTENT, kind ?? "", `${slug ?? ""}.md`)),
          anchor.scenario.id,
        ).toBe(true);
      }
      if (anchor.imposedTechniqueId) {
        const technique = anchor.imposedTechniqueId.split(".")[1] ?? "";
        expect(await exists(resolve(CONTENT, "technique", `${technique}.md`)), technique).toBe(
          true,
        );
      }
    }
  });
});

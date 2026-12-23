import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { STRUCTURATION_ANCHORS } from "./anchors.ts";

const TOPICS = resolve(import.meta.dirname, "../../../../content/topic");
const CRITERIA = ["cadre", "clarte", "appuis", "concision", "enchainements"] as const;

describe("anchors of structuration-evaluate", () => {
  test("are 6 for calibration and 10 for the test, with unique ids", () => {
    expect(new Set(STRUCTURATION_ANCHORS.map((a) => a.id)).size).toBe(STRUCTURATION_ANCHORS.length);
    expect(STRUCTURATION_ANCHORS.filter((a) => a.use === "calibration")).toHaveLength(6);
    expect(STRUCTURATION_ANCHORS.filter((a) => a.use === "test")).toHaveLength(10);
  });

  // The app's time cap must not interfere with a concision grade.
  test("stay within the time aimed at", () => {
    for (const anchor of STRUCTURATION_ANCHORS) {
      expect(anchor.durationMs, anchor.id).toBeLessThanOrEqual(anchor.targetMs);
    }
  });

  test("answer validated topics", async () => {
    const files = await Promise.all(
      (await readdir(TOPICS)).map((name) => readFile(resolve(TOPICS, name), "utf8")),
    );
    for (const anchor of STRUCTURATION_ANCHORS) {
      const file = files.find((text) => text.includes(`\nid: ${anchor.topicId}\n`));
      expect(file, anchor.id).toContain("status: validated");
    }
  });

  test("have their grades in range once graded, and none while waiting", () => {
    for (const anchor of STRUCTURATION_ANCHORS) {
      if (anchor.gradedBy.startsWith("awaiting")) {
        expect(anchor.grades, anchor.id).toBeUndefined();
        continue;
      }
      for (const key of CRITERIA) expect([0, 1, 2, 3], anchor.id).toContain(anchor.grades?.[key]);
    }
  });
});

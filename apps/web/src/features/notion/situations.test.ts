import { expect, test } from "vitest";
import corpus from "virtual:corpus";

import { situationOf } from "./situations.ts";

test("every example of the shipped lessons has a hue and an icon of its own", () => {
  const labels = corpus.flatMap((entry) =>
    entry.kind === "lesson" ? entry.examples.map((example) => example.situation) : [],
  );
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) expect(situationOf(label).hue, label).not.toBe("other");
});

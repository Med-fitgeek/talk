import { describe, expect, test } from "vitest";

import { tie } from "./tie.ts";

describe("tie", () => {
  test("keeps French punctuation with its word", () => {
    expect(tie("Sans « comme » : vraiment ?")).toBe(
      "Sans «\u00a0comme\u00a0»\u00a0: vraiment\u00a0?",
    );
  });
});

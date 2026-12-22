import { describe, expect, test } from "vitest";

import { gradeTypedWord } from "./word-review.ts";

describe("gradeTypedWord (definition to word)", () => {
  test("ignores case, accents and surrounding spaces", () => {
    for (const answer of ["élaborer", "  Elaborer ", "ÉLABORER", "e\u0301laborer"]) {
      expect(gradeTypedWord("élaborer", answer)).toBe("good");
    }
  });

  test("ignores the shape of the apostrophe (phones type ’)", () => {
    expect(gradeTypedWord("couper l'herbe", "couper l’herbe")).toBe("good");
    expect(gradeTypedWord("couper l’herbe", "couper l'herbe")).toBe("good");
    expect(gradeTypedWord("couper l'herbe", "couper lherbe")).toBe("again");
  });

  test("ignores ligatures, in the form as in the answer", () => {
    for (const [form, answer] of [
      ["œuvrer", "oeuvrer"],
      ["oeuvrer", "Œuvrer"],
      ["cæcum", "caecum"],
      ["ex aequo", "ex æquo"],
    ] as const) {
      expect(gradeTypedWord(form, answer), answer).toBe("good");
    }
    expect(gradeTypedWord("œuvrer", "ouvrer")).toBe("again");
  });

  test("anything else is a failed review", () => {
    for (const answer of ["élabore", "concevoir", "", "é laborer"]) {
      expect(gradeTypedWord("élaborer", answer)).toBe("again");
    }
  });
});

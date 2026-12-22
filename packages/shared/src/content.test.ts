import { describe, expect, test } from "vitest";

import { Word } from "./content.ts";

const word = {
  id: "word.elaborer",
  kind: "word",
  module: "vocabulaire",
  level: 1,
  version: 1,
  status: "draft",
  form: "élaborer",
  partOfSpeech: "verbe transitif",
  definition: "Construire avec soin.",
  register: "courant",
  examples: ["Un.", "Deux."],
  theme: "verbes précis",
};

describe("Word.vagueSentence (F-40)", () => {
  test("is optional, and holds one vague word between brackets", () => {
    expect(Word.safeParse(word).success).toBe(true);
    const sentence = "Il faut [faire] un plan d'action avant vendredi.";
    expect(Word.safeParse({ ...word, vagueSentence: sentence }).success).toBe(true);
  });

  test.each([
    "Il faut faire un plan.",
    "Il faut [] un plan.",
    "Il faut [faire] un [plan].",
    "Il faut [faire un plan.",
  ])("rejects %s", (vagueSentence) => {
    expect(Word.safeParse({ ...word, vagueSentence }).success).toBe(false);
  });
});

import { describe, expect, test } from "vitest";

import { ContentItem, Word } from "./content.ts";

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

describe("Topic (ADR 0011)", () => {
  const topic = {
    id: "topic.teletravail",
    kind: "topic",
    module: "structuration",
    level: 1,
    version: 1,
    status: "draft",
    question: "Faut-il un jour sans réunion par semaine ?",
    theme: "vie d'équipe",
  };

  test("is a corpus item with a question and a theme", () => {
    expect(ContentItem.safeParse(topic).success).toBe(true);
  });

  test.each(["question", "theme"])("needs its %s", (field) => {
    expect(ContentItem.safeParse({ ...topic, [field]: "" }).success).toBe(false);
  });
});

describe("test versions (ADR 0012)", () => {
  const base = {
    level: 1,
    version: 1,
    status: "draft",
    sources: ["redaction-interne"],
  };
  const sentence = {
    ...base,
    id: "sentence.plan",
    kind: "sentence",
    module: "vocabulaire",
    form: 1,
    sentence: "Il faut [faire] un plan avant vendredi.",
    partOfSpeech: "verbe",
    accepted: ["établir", "élaborer", "dresser"],
  };
  const excerpt = {
    ...base,
    id: "excerpt.mer",
    kind: "excerpt",
    module: "figures",
    form: 3,
    text: "Ce dossier est un marécage.",
    figure: "figure.metaphore",
  };

  test("accepts a sentence and an excerpt", () => {
    expect(ContentItem.safeParse(sentence).success).toBe(true);
    expect(ContentItem.safeParse(excerpt).success).toBe(true);
  });

  test("rejects a sentence without exactly one bracketed passage or three answers", () => {
    for (const bad of [
      { ...sentence, sentence: "Il faut faire un plan." },
      { ...sentence, sentence: "Il [faut] [faire] un plan." },
      { ...sentence, accepted: ["établir", "élaborer"] },
    ]) {
      expect(ContentItem.safeParse(bad).success).toBe(false);
    }
  });

  test("requires a form from 1 to 3 on a sentence and an excerpt", () => {
    const { form: _, ...noForm } = excerpt;
    expect(ContentItem.safeParse(noForm).success).toBe(false);
    expect(ContentItem.safeParse({ ...sentence, form: 4 }).success).toBe(false);
  });

  test("allows a form on a scenario and a topic", () => {
    const topic = {
      ...base,
      id: "topic.essai",
      kind: "topic",
      module: "structuration",
      question: "Faut-il prévoir ?",
      theme: "organisation",
      form: 2,
    };
    const scenario = {
      ...base,
      id: "scenario.essai",
      kind: "scenario",
      module: "repartie",
      register: "humour",
      setting: "quotidien",
      context: "Entre amis.",
      theirLine: "Encore en retard ?",
      suggestedTechniques: [],
      form: 1,
    };
    expect(ContentItem.safeParse(topic).success).toBe(true);
    expect(ContentItem.safeParse(scenario).success).toBe(true);
  });
});

describe("Introduction (T6.3d)", () => {
  const introduction = {
    id: "introduction.vocabulaire-1",
    kind: "introduction",
    module: "vocabulaire",
    level: 1,
    version: 1,
    status: "draft",
    text: "Ce niveau réunit des verbes précis.",
  };

  test("presents a level of words or of figures", () => {
    expect(ContentItem.safeParse(introduction).success).toBe(true);
    expect(ContentItem.safeParse({ ...introduction, module: "figures" }).success).toBe(true);
  });

  test.each([{ text: "" }, { module: "repartie" }])("rejects %o", (override) => {
    expect(ContentItem.safeParse({ ...introduction, ...override }).success).toBe(false);
  });
});

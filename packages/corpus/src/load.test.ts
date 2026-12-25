import { mkdir, mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";

import { describe, expect, test } from "vitest";

import { loadCorpus, validatedEntries, validationCounts } from "./load.ts";
import { figures, head, sheets, version } from "./version-fixture.ts";

const SPECS_CONTENT = resolve(import.meta.dirname, "../../../specs/content");
const SOURCES = "| Clé | Source |\n|---|---|\n| `redaction-interne` | Rédaction originale |\n";

async function corpusDir(files: Record<string, string>, sources = SOURCES): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "talk-corpus-"));
  await writeFile(join(dir, "SOURCES.md"), sources);
  for (const [path, text] of Object.entries(files)) {
    await mkdir(join(dir, path, ".."), { recursive: true });
    await writeFile(join(dir, path), text);
  }
  return dir;
}

function technique(overrides: Record<string, string> = {}, body = "") {
  const fields: Record<string, string> = {
    id: "technique.recadrer",
    kind: "technique",
    module: "repartie",
    level: "1",
    version: "1",
    status: "validated",
    validatedBy: "user",
    validatedAt: "2026-12-17",
    order: "1",
    sources: "[redaction-interne]",
    name: "Recadrer",
    principle: "Déplacer la discussion.",
    whenToUse: "[Quand le critère vous désavantage.]",
    whenToAvoid: "[Quand la question est légitime.]",
    examples: `
  - { register: informel, theirLine: "Tu es en retard.", answer: "Parlons de l'heure de départ.", comment: Recadre. }
  - { register: humour, theirLine: "Encore toi ?", answer: "Toujours fidèle.", comment: Léger. }`,
    ...overrides,
  };
  const header = Object.entries(fields)
    .filter(([, value]) => value !== "")
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
  return `---\n${header}\n---\n${body}`;
}

function scenario(status: string, techniqueId: string) {
  return `---
id: scenario.retard
kind: scenario
module: repartie
level: 1
version: 1
status: ${status}
${status === "validated" ? "validatedBy: agent\nvalidatedAt: 2026-12-20\n" : ""}register: pro-assertif
setting: travail
context: Réunion d'équipe fictive.
theirLine: "Tu rends toujours tes dossiers en retard."
suggestedTechniques: [${techniqueId}]
---
`;
}

async function errorsOf(files: Record<string, string>, sources?: string) {
  return (await loadCorpus(await corpusDir(files, sources))).errors.map((e) => e.message);
}

test("the reference examples in the specs are valid", async () => {
  const files: Record<string, string> = {};
  for (const name of await readdir(join(SPECS_CONTENT, "examples"))) {
    const [kind, ...rest] = basename(name, ".md").split(".");
    const example = await readFile(join(SPECS_CONTENT, "examples", name), "utf8");
    // The persona example of the specs predates `setting` (ADR 0019).
    files[`${kind ?? ""}/${rest.join(".")}.md`] =
      kind === "persona" ? example.replace(/^register: .*$/m, "$&\nsetting: travail") : example;
  }
  const corpus = await loadCorpus(
    await corpusDir(files, await readFile(join(SPECS_CONTENT, "SOURCES.md"), "utf8")),
  );
  expect(corpus.errors).toEqual([]);
  expect(corpus.entries).toHaveLength(Object.keys(files).length);
});

test("loads a valid item with its Markdown body and defaults", async () => {
  const dir = await corpusDir({
    "technique/recadrer.md": technique({}, "\nRecadrer n'est pas éluder.\n"),
  });
  const corpus = await loadCorpus(dir);
  expect(corpus.errors).toEqual([]);
  expect(corpus.entries[0]).toMatchObject({
    id: "technique.recadrer",
    body: "Recadrer n'est pas éluder.",
  });
});

test("only validated items are embedded", async () => {
  const dir = await corpusDir({
    "technique/recadrer.md": technique(),
    "technique/brouillon.md": technique({
      id: "technique.brouillon",
      status: "draft",
      validatedBy: "",
      validatedAt: "",
      order: "2",
    }),
  });
  expect(validatedEntries(await loadCorpus(dir)).map((e) => e.id)).toEqual(["technique.recadrer"]);
});

test("content/reviews/ holds review and audit reports, not items", async () => {
  const dir = await corpusDir({
    "technique/recadrer.md": technique(),
    "reviews/2026-12-21-lot-1.md": "# Relecture\n\nPas un élément du corpus.\n",
  });
  const corpus = await loadCorpus(dir);
  expect(corpus.errors).toEqual([]);
  expect(corpus.entries).toHaveLength(1);
});

test("counts validated items by who validated them (ADR 0009)", async () => {
  const dir = await corpusDir({
    "technique/recadrer.md": technique(),
    "technique/reformuler.md": technique({
      id: "technique.reformuler",
      validatedBy: "agent",
      order: "2",
    }),
    "technique/brouillon.md": technique({
      id: "technique.brouillon",
      status: "draft",
      validatedBy: "",
      validatedAt: "",
      order: "3",
    }),
  });
  expect(validationCounts(await loadCorpus(dir))).toEqual({ user: 1, agent: 1 });
});

describe("rejects", () => {
  test("a validated item that does not say who validated it and when", async () => {
    const dir = await corpusDir({
      "technique/recadrer.md": technique({ validatedBy: "", validatedAt: "" }),
    });
    expect((await loadCorpus(dir)).errors.map((e) => e.message)).toEqual([
      "validatedBy: required when status is validated",
      "validatedAt: required when status is validated",
    ]);
  });

  test("a technique without an order (its place in the level)", async () => {
    const dir = await corpusDir({ "technique/recadrer.md": technique({ order: "" }) });
    expect((await loadCorpus(dir)).errors.map((e) => e.message)).toEqual([
      expect.stringMatching(/^order:/),
    ]);
  });

  test("two items of the same module and level with the same order", async () => {
    const dir = await corpusDir({
      "technique/recadrer.md": technique(),
      "technique/reformuler.md": technique({ id: "technique.reformuler" }),
    });
    expect((await loadCorpus(dir)).errors).toEqual([
      {
        file: "technique/reformuler.md",
        message: "order 1 is already used by technique.recadrer in repartie level 1",
      },
    ]);
  });

  test("a draft that still carries a validation trace", async () => {
    const dir = await corpusDir({
      "technique/recadrer.md": technique({ status: "draft" }),
    });
    expect((await loadCorpus(dir)).errors.map((e) => e.message)).toEqual([
      "validatedBy: only allowed when status is validated",
      "validatedAt: only allowed when status is validated",
    ]);
  });

  test("an unknown validator and a date that is not YYYY-MM-DD", async () => {
    const dir = await corpusDir({
      "technique/recadrer.md": technique({ validatedBy: "claude", validatedAt: "17/12/2026" }),
    });
    const messages = (await loadCorpus(dir)).errors.map((e) => e.message);
    expect(messages).toHaveLength(2);
    expect(messages[0]).toMatch(/^validatedBy:/);
    expect(messages[1]).toMatch(/^validatedAt:/);
  });

  test("a missing header and invalid YAML", async () => {
    expect(await errorsOf({ "technique/a.md": "pas d'en-tête" })).toEqual([
      expect.stringContaining("Missing YAML header"),
    ]);
    expect(await errorsOf({ "technique/a.md": "---\nid: [\n---\n" })).toEqual([
      expect.stringContaining("Invalid YAML"),
    ]);
  });

  test("an unquoted French colon that turns a string into a mapping", async () => {
    const errors = await errorsOf({
      "technique/recadrer.md": technique({
        whenToAvoid: "\n  - Quand la question est légitime : réponds directement.",
      }),
    });
    expect(errors).toEqual([expect.stringContaining("whenToAvoid.0")]);
  });

  test("missing fields, wrong types and unknown fields", async () => {
    const errors = await errorsOf({
      "technique/recadrer.md": technique({ principle: "", level: "deux", nom: "typo" }),
    });
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining("principle"),
        expect.stringContaining("level"),
        expect.stringContaining('"nom"'),
      ]),
    );
  });

  test("an id that does not match the file or folder", async () => {
    expect(await errorsOf({ "technique/autre.md": technique() })).toEqual([
      'id must be "technique.autre" to match the file, found "technique.recadrer"',
    ]);
    expect(await errorsOf({ "word/recadrer.md": technique() })).toEqual(
      expect.arrayContaining([expect.stringContaining('kind "technique" is in the "word" folder')]),
    );
  });

  test("an unknown source key", async () => {
    expect(
      await errorsOf({ "technique/recadrer.md": technique({ sources: "[larousse]" }) }),
    ).toEqual(['Unknown source "larousse": add it to content/SOURCES.md']);
  });

  test("a figure overlapping an unknown figure", async () => {
    const litote = await readFile(join(SPECS_CONTENT, "examples", "figure.litote.md"), "utf8");
    const files = {
      "figure/litote.md": litote.replace("\nname:", "\noverlaps: [figure.inconnue]\nname:"),
    };
    expect(await errorsOf(files)).toEqual(['overlaps: no figure "figure.inconnue"']);
  });

  test("a technique requiring a missing or unvalidated framework (F-32)", async () => {
    const files = { "technique/recadrer.md": technique({ requires: "framework.inconnu" }) };
    expect(await errorsOf(files)).toEqual(['requires: no framework "framework.inconnu"']);

    const prep = await readFile(join(SPECS_CONTENT, "examples", "framework.prep.md"), "utf8").then(
      (text) =>
        text.replace(/^status: .*$/m, "status: draft").replace(/^validated(By|At): .*\n/gm, ""),
    );
    expect(
      await errorsOf(
        {
          "technique/recadrer.md": technique({ requires: "framework.prep" }),
          "framework/prep.md": prep,
        },
        await readFile(join(SPECS_CONTENT, "SOURCES.md"), "utf8"),
      ),
    ).toEqual(['requires: "framework.prep" is not validated yet']);
  });

  test("a scenario pointing to a missing or unvalidated technique", async () => {
    expect(
      await errorsOf({ "scenario/retard.md": scenario("draft", "technique.inconnue") }),
    ).toEqual(['suggestedTechniques: no technique "technique.inconnue"']);
    expect(
      await errorsOf({
        "technique/recadrer.md": technique({ status: "draft", validatedBy: "", validatedAt: "" }),
        "scenario/retard.md": scenario("validated", "technique.recadrer"),
      }),
    ).toEqual(['suggestedTechniques: "technique.recadrer" is not validated yet']);
  });

  test("a framework example whose parts do not match its steps", async () => {
    const framework = await readFile(join(SPECS_CONTENT, "examples/framework.prep.md"), "utf8");
    const broken = framework.replace("    exemple:", "    illustration:");
    expect(
      await errorsOf(
        { "framework/prep.md": broken },
        await readFile(join(SPECS_CONTENT, "SOURCES.md"), "utf8"),
      ),
    ).toEqual([expect.stringContaining("example.parts must have exactly the step keys")]);
  });

  test("stray files and unknown folders", async () => {
    expect(await errorsOf({ "notes.txt": "x", "techniques/a.md": technique() })).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Unexpected file"),
        expect.stringContaining("Unknown kind folder"),
      ]),
    );
  });
});

describe("excerpts (ADR 0012)", () => {
  const excerpt = (status: string) => `---
id: excerpt.mer
kind: excerpt
module: figures
level: 1
version: 1
status: ${status}
${status === "validated" ? "validatedBy: agent\nvalidatedAt: 2026-12-23\n" : ""}form: 1
text: Ce dossier est un marécage.
figure: figure.metaphore
---
`;
  const figure = (status: string) => `---
id: figure.metaphore
kind: figure
module: figures
level: 1
version: 1
status: ${status}
${status === "validated" ? "validatedBy: user\nvalidatedAt: 2026-12-17\n" : ""}name: Métaphore
family: analogie
definition: Désigner une chose par une autre.
effect: Image.
oralUse: En réunion.
classicExamples: [un, deux]
conversationExamples: [un, deux]
---
`;

  test("names a figure that exists, validated when the excerpt is", async () => {
    const missing = await loadCorpus(await corpusDir({ "excerpt/mer.md": excerpt("draft") }));
    expect(missing.errors.map((e) => e.message)).toEqual(['figure: no figure "figure.metaphore"']);

    const early = await loadCorpus(
      await corpusDir({
        "excerpt/mer.md": excerpt("validated"),
        "figure/metaphore.md": figure("draft"),
      }),
    );
    expect(early.errors.filter((e) => e.file.startsWith("excerpt")).map((e) => e.message)).toEqual([
      'figure: "figure.metaphore" is not validated yet',
    ]);

    const fine = await loadCorpus(
      await corpusDir({
        "excerpt/mer.md": excerpt("validated"),
        "figure/metaphore.md": figure("validated"),
      }),
    );
    // One validated excerpt alone is not a full version: only its own file is looked at here.
    expect(fine.errors.filter((e) => e.file.startsWith("excerpt"))).toEqual([]);
  });
});

describe("test version counts (ADR 0012)", () => {
  const errorsOf = async (files: Record<string, string>) =>
    (await loadCorpus(await corpusDir({ ...sheets, ...files }))).errors.map(
      (e) => `${e.file}: ${e.message}`,
    );

  test("accepts complete versions, and none at all", async () => {
    expect(await errorsOf({})).toEqual([]);
    expect(await errorsOf({ ...version(1), ...version(2) })).toEqual([]);
  });

  test("counts the validated items of a version once one of them is validated", async () => {
    const files = version();
    delete files["topic/t1-0.md"];
    files["sentence/p1-0.md"] = `${head("sentence", "p1-0", "vocabulaire", "draft")}form: 1
sentence: Il faut [faire] ça.
partOfSpeech: verbe
accepted: [a, b, c]
---
`;
    expect(await errorsOf(files)).toEqual([
      "test version 1: 1 topic, expected 2",
      "test version 1: 9 sentence, expected 10",
    ]);
  });

  test("requires the four registers and ten different figures", async () => {
    const files = version();
    files["scenario/s1-2.md"] = (files["scenario/s1-2.md"] ?? "").replace("informel", "humour");
    files["excerpt/e1-f9.md"] = (files["excerpt/e1-f9.md"] ?? "").replace("figure.f9", "figure.f8");
    expect(await errorsOf(files)).toEqual([
      "test version 1: no scenario in the informel register",
      "test version 1: excerpts must show 10 different figures",
    ]);
  });

  test("requires the same figures in every version", async () => {
    const other = [...figures.slice(0, 9), "f10"];
    expect(await errorsOf({ ...version(1), ...version(2, other) })).toEqual([
      "test version 2: excerpts must show the same figures as version 1",
    ]);
  });
});

describe("level introductions (T6.3d)", () => {
  test("hold at most two sentences (ADR 0020)", async () => {
    const dir = resolve(import.meta.dirname, "../../../content/introduction");
    for (const file of await readdir(dir)) {
      const source = await readFile(join(dir, file), "utf8");
      const text = /text: >-\n((?: {2}.*\n)+)/.exec(source)?.[1] ?? "";
      expect(text, file).not.toBe("");
      expect(text.match(/[.!?](?=\s|$)/g)?.length, file).toBeLessThanOrEqual(2);
    }
  });

  const introduction = (slug: string, status: string, level = 1) =>
    `${head("introduction", slug, "vocabulaire", status).replace("level: 1", `level: ${String(level)}`)}text: Ce niveau réunit des verbes précis.
---
`;
  const word = `${head("word", "jalon", "vocabulaire", "validated")}form: jalon
partOfSpeech: nom
definition: Repère.
register: courant
examples: [Un., Deux.]
theme: projet
---
`;

  test("presents a level that holds validated elements", async () => {
    const errors = await errorsOf({
      "word/jalon.md": word,
      "introduction/vocabulaire-1.md": introduction("vocabulaire-1", "validated"),
    });
    expect(errors).toEqual([]);
  });

  test("a level has one introduction", async () => {
    const errors = await errorsOf({
      "word/jalon.md": word,
      "introduction/vocabulaire-1.md": introduction("vocabulaire-1", "validated"),
      "introduction/autre.md": introduction("autre", "draft"),
    });
    expect(errors.join()).toContain("already has an introduction");
  });

  test("a validated one needs validated elements in its level", async () => {
    const errors = await errorsOf({
      "word/jalon.md": word,
      "introduction/vocabulaire-2.md": introduction("vocabulaire-2", "validated", 2),
    });
    expect(errors.join()).toContain("no validated word or figure");
  });
});

describe("lessons (ADR 0019)", () => {
  const figure = (status: string) => `---
id: figure.metaphore
kind: figure
module: figures
level: 1
version: 1
status: ${status}
${status === "validated" ? "validatedBy: agent\nvalidatedAt: 2026-12-25\n" : ""}name: Métaphore
family: analogie
definition: Désigner une chose par une autre.
effect: Frappe.
oralUse: En image.
classicExamples: [Un., Deux.]
conversationExamples: [Un., Deux.]
---
`;
  const question = (answer: number) =>
    `{ question: Laquelle ?, options: [Une., Autre.], answer: ${String(answer)}, explanation: Parce que. }`;
  const lesson = (
    slug: string,
    { status = "validated", answer = 1, target = "figure.metaphore" },
  ) =>
    `---
id: lesson.${slug}
kind: lesson
module: figures
level: 1
version: 1
status: ${status}
${status === "validated" ? "validatedBy: agent\nvalidatedAt: 2026-12-25\n" : ""}target: ${target}
idea: Une idée.
illustration: { from: a, to: b, sentence: A est b. }
examples:
  - { situation: En famille, text: Un. }
  - { situation: Entre amis, text: Deux. }
  - { situation: Au travail, text: Trois. }
trap: ${question(answer)}
recognize:
  - ${question(0)}
  - ${question(1)}
applyTopics: [a, b, c]
freeTopics: [a, b, c, d]
replies: [Un ?, Deux ?]
---
`;

  const technique = `---
id: technique.reformuler
kind: technique
module: repartie
level: 1
order: 1
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
name: Reformuler
principle: Redire.
whenToUse: [Souvent.]
whenToAvoid: [Parfois.]
examples:
  - { register: informel, theirLine: A., answer: B., comment: C. }
  - { register: informel, theirLine: D., answer: E., comment: F. }
---
`;
  const line = "speaker: Ton ami, line: Alors ?, register: informel";
  const lines = (n: number, extra = "") =>
    Array.from({ length: n }, () => `\n  - { ${extra}${line} }`).join("");
  const techniqueLesson = (practice: string) =>
    `---
id: lesson.reformuler
kind: lesson
module: repartie
level: 1
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-25
target: technique.reformuler
idea: Une idée.
examples:
  - { situation: En famille, text: "« Un. » Toi : « Deux. »" }
  - { situation: Entre amis, text: "« Trois ? » Toi : « Quatre. »" }
  - { situation: Au travail, text: "« Cinq. » Toi : « Six ? »" }
trap: ${question(1)}
recognize:
  - ${question(0)}
  - ${question(1)}
${practice}
---
`;
  const practice = `applyLines:${lines(3)}
situations:${lines(4, "situation: En famille, ")}
challengeLines:${lines(2)}`;

  test("a technique's lesson has lines to answer, each with its register", async () => {
    const errors = await errorsOf({
      "technique/reformuler.md": technique,
      "lesson/reformuler.md": techniqueLesson(practice),
    });
    expect(errors).toEqual([]);
  });

  test("a lesson has the practice of its kind of notion, and only that", async () => {
    const errors = await errorsOf({
      "technique/reformuler.md": technique,
      "lesson/reformuler.md": techniqueLesson(`applyTopics: [a, b, c]
freeTopics: [a, b, c, d]
replies: [Un ?, Deux ?]`),
    });
    expect(errors.join()).toContain("applyLines: required for a technique");
    expect(errors.join()).toContain("applyTopics: only for a figure");
  });

  test("a technique's examples are a line and a reply, which the app shows apart", async () => {
    const errors = await errorsOf({
      "technique/reformuler.md": technique,
      "lesson/reformuler.md": techniqueLesson(practice).replace("« Un. » Toi : « Deux. »", "Un."),
    });
    expect(errors.join()).toContain("examples.0.text");
  });

  test("accepts the lesson of a validated notion", async () => {
    const errors = await errorsOf({
      "figure/metaphore.md": figure("validated"),
      "lesson/metaphore.md": lesson("metaphore", {}),
    });
    expect(errors).toEqual([]);
  });

  test("its notion exists, and is validated when the lesson is", async () => {
    const missing = await errorsOf({ "lesson/metaphore.md": lesson("metaphore", {}) });
    expect(missing.join()).toContain('no figure, technique or framework "figure.metaphore"');
    const draft = await errorsOf({
      "figure/metaphore.md": figure("draft"),
      "lesson/metaphore.md": lesson("metaphore", {}),
    });
    expect(draft.join()).toContain("is not validated yet");
  });

  test("a notion has one lesson", async () => {
    const errors = await errorsOf({
      "figure/metaphore.md": figure("validated"),
      "lesson/metaphore.md": lesson("metaphore", {}),
      "lesson/autre.md": lesson("autre", { status: "draft" }),
    });
    expect(errors.join()).toContain("already has a lesson");
  });

  test("the answer of a question is one of its options", async () => {
    const errors = await errorsOf({
      "figure/metaphore.md": figure("validated"),
      "lesson/metaphore.md": lesson("metaphore", { answer: 2 }),
    });
    expect(errors.join()).toContain("answer: no option 2");
  });
});

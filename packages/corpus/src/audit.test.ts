import { describe, expect, test } from "vitest";

import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { auditSampleSize, buildAudit, drawSample, seededRandom } from "./audit.ts";
import { sheets, version } from "./version-fixture.ts";

// specs/docs/content-validation.md: items 10 % (at least 3), anchors 20 % (at least 2).
describe("auditSampleSize", () => {
  test("items: 10 % rounded up, at least 3, never more than the batch", () => {
    expect(auditSampleSize("item", 40)).toBe(4);
    expect(auditSampleSize("item", 25)).toBe(3);
    expect(auditSampleSize("item", 12)).toBe(3);
    expect(auditSampleSize("item", 2)).toBe(2);
    expect(auditSampleSize("item", 0)).toBe(0);
  });

  test("anchors: 20 % rounded up, at least 2", () => {
    expect(auditSampleSize("anchor", 12)).toBe(3);
    expect(auditSampleSize("anchor", 5)).toBe(2);
    expect(auditSampleSize("anchor", 1)).toBe(1);
  });
});

describe("drawSample", () => {
  const ids = Array.from({ length: 30 }, (_, i) => `word.w-${String(i)}`);

  test("draws distinct ids from the batch", () => {
    const sample = drawSample(ids, 3, seededRandom(1));
    expect(sample).toHaveLength(3);
    expect(new Set(sample).size).toBe(3);
    for (const id of sample) expect(ids).toContain(id);
  });

  test("the same seed gives the same sample, so an audit can be redrawn and checked", () => {
    expect(drawSample(ids, 5, seededRandom(42))).toEqual(drawSample(ids, 5, seededRandom(42)));
    expect(drawSample(ids, 5, seededRandom(42))).not.toEqual(drawSample(ids, 5, seededRandom(43)));
  });

  test("asking for the whole batch returns all of it", () => {
    expect([...drawSample(ids, 30, seededRandom(7))].sort()).toEqual([...ids].sort());
  });
});

describe("buildAudit", () => {
  const SOURCES = "| Clé | Source |\n|---|---|\n| `redaction-interne` | Rédaction originale |\n";
  function word(slug: string, validatedBy: string, validatedAt: string) {
    return `---
id: word.${slug}
kind: word
module: vocabulaire
level: 1
version: 1
status: validated
validatedBy: ${validatedBy}
validatedAt: ${validatedAt}
sources: [redaction-interne]
form: ${slug}
partOfSpeech: nom
definition: Une définition.
register: courant
examples: [Un exemple., Un autre exemple.]
theme: test
---
`;
  }

  async function testBatch() {
    const dir = await mkdtemp(join(tmpdir(), "talk-audit-"));
    await writeFile(join(dir, "SOURCES.md"), SOURCES);
    await mkdir(join(dir, "word"));
    // 12 words validated by the agent on the batch day, 2 by the agent earlier, 2 by the user.
    for (let i = 0; i < 12; i++) {
      await writeFile(
        join(dir, "word", `lot-${String(i)}.md`),
        word(`lot-${String(i)}`, "agent", "2026-12-21"),
      );
    }
    for (const slug of ["avant-1", "avant-2"]) {
      await writeFile(join(dir, "word", `${slug}.md`), word(slug, "agent", "2026-12-14"));
    }
    for (const slug of ["user-1", "user-2"]) {
      await writeFile(join(dir, "word", `${slug}.md`), word(slug, "user", "2026-12-21"));
    }
    return dir;
  }

  const anchors = [
    ...Array.from({ length: 6 }, (_, i) => ({
      id: `cons-${String(i)}`,
      prompt: "repartie-evaluate",
      gradedBy: "agent-consensus" as const,
      gradedAt: "2026-12-21",
    })),
    {
      id: "old",
      prompt: "repartie-evaluate",
      gradedBy: "agent-consensus" as const,
      gradedAt: "2026-12-01",
    },
    { id: "mine", prompt: "repartie-evaluate", gradedBy: "user" as const },
  ];

  test("samples the batch's agent-validated items and consensus anchors into a sheet", async () => {
    const audit = await buildAudit({
      contentDir: await testBatch(),
      date: "2026-12-21",
      seed: 1,
      anchors,
    });

    expect(audit.items.total).toBe(12);
    expect(audit.items.sample).toHaveLength(3);
    for (const id of audit.items.sample) expect(id).toMatch(/^word\.lot-/);
    expect(audit.anchors.total).toBe(6);
    expect(audit.anchors.sample).toHaveLength(2);
    for (const id of audit.anchors.sample) expect(id).toMatch(/^cons-/);

    expect(audit.sheet).toContain("# Fiche d'audit : lot du 2026-12-21");
    for (const id of audit.items.sample) {
      expect(audit.sheet).toContain(`| ${id} | content/word/${id.split(".")[1] ?? ""}.md |  |  |`);
    }
    for (const id of audit.anchors.sample)
      expect(audit.sheet).toContain(`| ${id} | repartie-evaluate |  |  |`);
    expect(audit.sheet).toMatch(/plus d'une erreur sur 10/);
  });

  test("a batch with items but no consensus anchors says so in the anchors section", async () => {
    const audit = await buildAudit({
      contentDir: await testBatch(),
      date: "2026-12-21",
      seed: 1,
      anchors: [],
    });
    expect(audit.sheet).toContain("Aucun ancrage noté par consensus dans ce lot.");
  });

  test("an empty batch says so instead of producing an empty sheet", async () => {
    const audit = await buildAudit({
      contentDir: await testBatch(),
      date: "2026-11-01",
      seed: 1,
      anchors,
    });
    expect(audit.items.total + audit.anchors.total).toBe(0);
    expect(audit.sheet).toBe("");
  });

  test("can be limited to one kind, when several batches were validated the same day", async () => {
    const contentDir = await testBatch();
    await mkdir(join(contentDir, "topic"));
    await writeFile(
      join(contentDir, "topic", "essai.md"),
      `---
id: topic.essai
kind: topic
module: structuration
level: 1
version: 1
status: validated
validatedBy: agent
validatedAt: 2026-12-21
question: "Un essai ?"
theme: test
---
`,
    );
    const audit = await buildAudit({
      contentDir,
      date: "2026-12-21",
      seed: 1,
      anchors,
      kind: "topic",
    });
    expect(audit.items).toEqual({ total: 1, sample: ["topic.essai"] });
    expect(audit.anchors.total).toBe(0);
    expect(audit.sheet).toContain("# Fiche d'audit : lot du 2026-12-21 (topic)");
  });
});

describe("buildAudit of the test items (ADR 0012)", () => {
  test("draws only the items reserved for the tests, and no anchors", async () => {
    const dir = await mkdtemp(join(tmpdir(), "talk-audit-"));
    const files = {
      "SOURCES.md": "| Clé | Source |\n|---|---|\n| `redaction-interne` | R |\n",
      ...sheets,
      ...version(),
    };
    for (const [path, text] of Object.entries(files)) {
      await mkdir(join(dir, path, ".."), { recursive: true });
      await writeFile(join(dir, path), text);
    }
    const audit = await buildAudit({
      contentDir: dir,
      date: "2026-12-23",
      seed: 1,
      testItems: true,
      anchors: [{ id: "x", prompt: "p", gradedBy: "agent-consensus", gradedAt: "2026-12-23" }],
    });
    // 5 scenarios, 2 topics, 10 sentences and 10 excerpts; the figure sheets are left out.
    expect(audit.items.total).toBe(27);
    expect(audit.items.sample).toHaveLength(3);
    expect(audit.anchors.total).toBe(0);
    expect(audit.sheet).toContain("versions de test");
  });
});

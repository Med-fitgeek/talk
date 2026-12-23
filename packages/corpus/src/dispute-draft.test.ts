import { ANCHORS, JOUTE_ANCHORS, PRODUCTION_ANCHORS, STRUCTURATION_ANCHORS } from "@talk/prompts";
import type { DisputedCase, ExerciseType } from "@talk/shared";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

import { draftAnchors, REWRITE } from "./dispute-draft.ts";
import { loadCorpus, validatedEntries } from "./load.ts";

const corpus = validatedEntries(await loadCorpus(resolve(import.meta.dirname, "../../../content")));
const SECRET = "Texte de l'apprenant avec Camille.";

const found = (exerciseType: ExerciseType, itemIds: string[]): DisputedCase => ({
  exerciseType,
  itemIds,
  prompt: { situation: SECRET, instruction: SECRET, constraints: ["register:courant", SECRET] },
  answerMode: "text",
  answerText: SECRET,
  metrics: { latencyMs: 1, wordsPerMinute: null },
  evaluation: { justification: SECRET },
  selfEvaluation: { comment: SECRET },
  promptVersion: SECRET,
  rubricVersion: SECRET,
  model: SECRET,
  ...(exerciseType === "joute"
    ? { joute: { turn: 1, turns: 4, exchanges: [{ line: SECRET, answer: SECRET }] } }
    : {}),
});

const draft = (cases: DisputedCase[]) =>
  draftAnchors(
    { kind: "talk-disputes", formatVersion: 1, exportedAt: "2027-01-01T00:00:00.000Z", cases },
    corpus,
  );

describe("draftAnchors", () => {
  test("copies no text of the export, for any exercise, from the corpus or the notebook", () => {
    const types = ["flash-drill", "joute", "speaking", "production"] as const;
    const drafts = draft(types.flatMap((t) => [found(t, ["notebook.x"]), found(t, [SECRET])]));
    expect(JSON.stringify(drafts)).not.toContain("Camille");
    expect(drafts).toHaveLength(8);
    for (const { anchor } of drafts) {
      expect(anchor).toMatchObject({ gradedBy: "claude-proposal", use: "test" });
      expect(anchor).not.toHaveProperty("grades");
      expect(JSON.stringify(anchor)).toContain(REWRITE);
    }
  });

  test("reads the corpus items again from content/", () => {
    const scenario = corpus.find((e) => e.kind === "scenario");
    const [drill] = draft([found("flash-drill", [scenario?.id ?? ""])]);
    expect(drill?.anchor).toMatchObject({
      scenario: { id: scenario?.id, context: expect.any(String) as unknown },
      answer: REWRITE,
    });
  });

  test("no anchor of the prompts is left to rewrite", () => {
    const anchors = [ANCHORS, JOUTE_ANCHORS, PRODUCTION_ANCHORS, STRUCTURATION_ANCHORS];
    expect(JSON.stringify(anchors)).not.toContain(REWRITE);
  });
});

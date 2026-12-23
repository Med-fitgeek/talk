import { ASSESSMENT_CONSTRAINT, type NewAttempt } from "@talk/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { DexieStore, TalkDatabase } from "../../storage/dexie-store.ts";
import { ProgressScreen } from "./ProgressScreen.tsx";

const NOW = new Date("2026-12-23T10:00:00Z");
const grade = (score: number) => ({ score, justification: "Note." });

const drill: NewAttempt = {
  sessionId: null,
  exerciseType: "flash-drill",
  itemIds: ["scenario.un"],
  prompt: { situation: "On te coupe la parole.", instruction: "", constraints: [] },
  answerMode: "text",
  answerText: "Je termine.",
  transcript: null,
  metrics: { latencyMs: 2000, wordsPerMinute: null },
  evaluation: {
    rubricVersion: "repartie-v1",
    criteria: { pertinence: grade(2), ton: grade(3), concision: grade(3), effet: grade(1) },
    detectedTechniques: [],
    improvement: "Ajoute une échéance.",
    modelAnswers: [
      { technique: "technique.a", text: "Une seconde." },
      { technique: "technique.b", text: "J'y viens." },
    ],
    privacyFlag: false,
  },
  selfEvaluation: null,
  disputed: false,
  promptVersion: "repartie-evaluate@1",
  rubricVersion: "repartie-v1",
  model: "m",
};

let db: TalkDatabase;
let store: DexieStore;
beforeEach(() => {
  db = new TalkDatabase(`progress-${crypto.randomUUID()}`);
  store = new DexieStore(db, () => NOW);
});
afterEach(async () => {
  cleanup();
  await db.delete();
});

describe("ProgressScreen", () => {
  test("says what is missing before there is any data", async () => {
    render(<ProgressScreen store={store} now={NOW} />);
    await screen.findByText("Régularité");
    expect(screen.getByText("Mots et figures acquis en production : 0")).toBeTruthy();
    expect(screen.getByText("Tes tests évalués apparaîtront ici.")).toBeTruthy();
    expect(screen.getAllByText("Pas encore de donnée.").length).toBeGreaterThan(0);
  });

  test("gives each curve its latest value in text (F-55)", async () => {
    await store.addAttempt(drill);
    render(<ProgressScreen store={store} now={NOW} />);
    await screen.findByRole("img", { name: "Pertinence. 2,0/3, semaine du 21/12" });
    expect(screen.getByRole("img", { name: /à l'écrit\. 2,0 s/ })).toBeTruthy();
  });

  test("lists the attempts with their evaluation, those of a test marked (F-56)", async () => {
    await store.addAttempt(drill);
    await store.addAttempt({
      ...drill,
      prompt: { ...drill.prompt, constraints: [ASSESSMENT_CONSTRAINT] },
      evaluation: null,
    });
    render(<ProgressScreen store={store} now={NOW} />);
    fireEvent.click(await screen.findByRole("button", { name: "Historique" }));
    expect(screen.getAllByText("Drill éclair")).toHaveLength(2);
    expect(screen.getAllByText("Test")).toHaveLength(1);
    expect(screen.getByText("Une seconde.")).toBeTruthy();
    expect(screen.getByText("Ajoute une échéance.")).toBeTruthy();
    expect(screen.getByText("Pas d'évaluation pour cette réponse.")).toBeTruthy();
  });
});

import {
  ASSESSMENT_CONSTRAINT,
  type CorpusEntry,
  type NewAttempt,
  type RepartieEvaluation,
} from "@talk/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { DexieStore, TalkDatabase } from "../../storage/dexie-store.ts";
import { ProgressScreen, type ProgressScreenProps } from "./ProgressScreen.tsx";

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
    render(<ProgressScreen store={store} corpus={[]} now={NOW} />);
    await screen.findByText("Régularité");
    expect(screen.getByText("Mots et figures acquis en production : 0")).toBeTruthy();
    expect(screen.getByText("Tes tests évalués apparaîtront ici.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Pertinence" }));
    expect(screen.getByText("Pas encore de donnée.")).toBeTruthy();
  });

  test("gives each curve its latest value in text (F-55)", async () => {
    await store.addAttempt(drill);
    render(<ProgressScreen store={store} corpus={[]} now={NOW} />);
    fireEvent.click(await screen.findByRole("button", { name: "Pertinence" }));
    screen.getByRole("img", { name: "Pertinence. 2,0/3, semaine du 21/12" });
    fireEvent.click(screen.getByRole("button", { name: "Délai à l'écrit" }));
    expect(screen.getByRole("img", { name: /à l'écrit\. 2,0 s/ })).toBeTruthy();
  });

  test("marks the day the chrono changed on the Rapidité and delay curves (ADR 0014)", async () => {
    await store.addAttempt(drill);
    await store.addAttempt({ ...drill, answerMode: "voice" });
    render(<ProgressScreen store={store} corpus={[]} now={NOW} />);
    for (const [pill, name] of [
      ["Rapidité", /^Rapidité\..*23\/12/],
      ["Délai à l'oral", /à l'oral.*23\/12/],
      ["Délai à l'écrit", /à l'écrit.*23\/12/],
    ] as const) {
      fireEvent.click(await screen.findByRole("button", { name: pill }));
      expect(screen.getByRole("img", { name }).querySelector(".chart-change")).not.toBeNull();
      expect(screen.getByText(/les mesures d'avant l'incluent/)).toBeTruthy();
    }
  });

  test("drops the mark once the change is older than the weeks shown", async () => {
    await store.addAttempt(drill);
    render(<ProgressScreen store={store} corpus={[]} now={new Date("2027-06-01T10:00:00Z")} />);
    fireEvent.click(await screen.findByRole("button", { name: "Rapidité" }));
    expect(document.querySelector(".chart-change")).toBeNull();
  });

  test("lists the attempts with their evaluation, those of a test marked (F-56)", async () => {
    await store.addAttempt(drill);
    await store.addAttempt({
      ...drill,
      prompt: { ...drill.prompt, constraints: [ASSESSMENT_CONSTRAINT] },
      evaluation: null,
    });
    render(<ProgressScreen store={store} corpus={[]} now={NOW} />);
    fireEvent.click(await screen.findByRole("button", { name: "Historique" }));
    expect(screen.getAllByText("Drill éclair")).toHaveLength(2);
    expect(screen.getAllByText("Test")).toHaveLength(1);
    expect(screen.getByText("Une seconde.")).toBeTruthy();
    expect(screen.getByText("Ajoute une échéance.")).toBeTruthy();
    expect(screen.getByText("Pas d'évaluation pour cette réponse.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Aujourd'hui" })).toBeTruthy();
    expect(screen.getByText("2,3/3")).toBeTruthy();
    expect(screen.getByText("Non évalué")).toBeTruthy();
  });
});

// T5.0, ADR 0013: an answer given offline is evaluated from the history.
describe("History, an answer left without evaluation", () => {
  const corpus: readonly CorpusEntry[] = [
    {
      kind: "scenario",
      id: "scenario.un",
      module: "repartie",
      level: 1,
      status: "validated",
      register: "pro-assertif",
      context: "Réunion fictive.",
      theirLine: "C'est trop long.",
      suggestedTechniques: ["technique.a"],
    } as unknown as CorpusEntry,
    {
      kind: "technique",
      id: "technique.a",
      module: "repartie",
      level: 1,
      order: 1,
      status: "validated",
      name: "A",
      principle: "P",
      whenToUse: ["U"],
      whenToAvoid: ["V"],
    } as unknown as CorpusEntry,
  ];
  const pending: NewAttempt = {
    ...drill,
    itemIds: ["scenario.un", "technique.a"],
    prompt: {
      situation: "Réunion fictive.",
      instruction: "",
      constraints: ["register:pro-assertif", "timeLimitSeconds:20"],
    },
    evaluation: null,
    promptVersion: null,
    rubricVersion: null,
    model: null,
  };
  const evaluation = {
    ...(drill.evaluation as object),
    criteria: {
      pertinence: grade(2),
      ton: grade(3),
      concision: grade(3),
      effet: grade(1),
      technique: grade(2),
    },
  } as unknown as RepartieEvaluation;

  async function openHistory(props: Partial<ProgressScreenProps>) {
    render(<ProgressScreen store={store} now={NOW} corpus={corpus} {...props} />);
    fireEvent.click(await screen.findByRole("button", { name: "Historique" }));
  }

  test("is evaluated on demand, stored, and counts for the imposed technique", async () => {
    const stored = await store.addAttempt(pending);
    const evaluate = vi.fn().mockResolvedValue({
      evaluation,
      promptVersion: "repartie-evaluate@2",
      rubricVersion: "repartie-v1",
      model: "m",
    });
    const onProduction = vi.fn();
    await openHistory({ client: { evaluate, joute: vi.fn() }, onProduction });
    fireEvent.click(screen.getByRole("button", { name: "Évaluer" }));

    expect(await screen.findByText("Ajoute une échéance.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Évaluer" })).toBeNull();
    expect(evaluate.mock.calls[0]?.[0]).toMatchObject({
      exerciseType: "flash-drill",
      scenario: { id: "scenario.un" },
      imposedTechniqueId: "technique.a",
      timeLimitSeconds: 20,
      answer: "Je termine.",
    });
    expect((await store.listAttempts())[0]).toMatchObject({
      evaluation,
      promptVersion: "repartie-evaluate@2",
    });
    expect(onProduction).toHaveBeenCalledWith(
      "technique.a",
      "example-to-technique",
      true,
      stored.createdAt,
    );
  });

  test("says when the evaluation fails, and lets the learner ask again", async () => {
    await store.addAttempt(pending);
    const evaluate = vi.fn().mockRejectedValue(new Error("boom"));
    await openHistory({ client: { evaluate, joute: vi.fn() } });
    fireEvent.click(screen.getByRole("button", { name: "Évaluer" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Évaluer" })).toBeEnabled();
  });

  test("offers nothing for a test answer, nor for a drill left unanswered", async () => {
    await store.addAttempt({ ...pending, answerText: "" });
    await store.addAttempt({
      ...pending,
      prompt: { ...pending.prompt, constraints: [ASSESSMENT_CONSTRAINT] },
    });
    await openHistory({});
    expect(screen.queryByRole("button", { name: "Évaluer" })).toBeNull();
  });
});

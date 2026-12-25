import type { FlashDrill } from "@talk/engine";
import type { EvaluateDone, EvaluateRequest, RepartieEvaluation } from "@talk/shared";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { ApiError, type EvaluateHandlers } from "../../api/client.ts";
import { DexieStore, TalkDatabase } from "../../storage/dexie-store.ts";
import type { DrillAnswer } from "../flash-drill/FlashDrill.tsx";
import { Feedback } from "./Feedback.tsx";

const drill: FlashDrill = {
  scenario: {
    id: "scenario.oui-ou-non",
    kind: "scenario",
    module: "repartie",
    level: 1,
    version: 1,
    status: "validated",
    sources: [],
    register: "pro-assertif",
    setting: "travail",
    context: "Réunion de direction sur un projet complexe.",
    theirLine: "Réponds juste par oui ou par non : ton projet est en retard ?",
    suggestedTechniques: [],
    body: "",
  },
  timeLimitSeconds: 20,
  imposedTechniqueId: null,
  imposedFramework: null,
  techniques: [
    {
      id: "technique.reformuler",
      kind: "technique",
      order: 1,
      module: "repartie",
      level: 1,
      version: 1,
      status: "validated",
      sources: [],
      name: "Reformuler",
      principle: "Redire la question avec ses mots.",
      whenToUse: ["Question floue"],
      whenToAvoid: ["Question simple"],
      examples: [],
      body: "",
    },
    {
      id: "technique.silence-assume",
      kind: "technique",
      order: 2,
      module: "repartie",
      level: 1,
      version: 1,
      status: "validated",
      sources: [],
      name: "Silence assumé",
      principle: "Laisser un temps avant de répondre.",
      whenToUse: ["Pression"],
      whenToAvoid: ["Urgence"],
      examples: [],
      body: "",
    },
  ],
};

const answer: DrillAnswer = {
  answerMode: "text",
  answerText: "En retard sur quoi exactement ?",
  transcript: null,
  // 3 s on a 20 s chrono: under 25 %, Rapidité 3.
  metrics: { latencyMs: 3000, wordsPerMinute: null },
};

const evaluation: RepartieEvaluation = {
  rubricVersion: "repartie-v1",
  criteria: {
    pertinence: { score: 2, justification: "Répond à l'enjeu en demandant le critère." },
    ton: { score: 3, justification: "Ferme et courtois." },
    concision: { score: 3, justification: "Une phrase." },
    effet: { score: 2, justification: "Désamorce le piège du oui ou non." },
  },
  detectedTechniques: ["technique.reformuler"],
  improvement: "Ajoute ta lecture du calendrier après la question.",
  modelAnswers: [
    { technique: "technique.reformuler", text: "En retard par rapport à quel jalon ?" },
    { technique: "technique.silence-assume", text: "… Non. Et je peux te dire pourquoi." },
  ],
  privacyFlag: false,
};

const done: EvaluateDone = {
  evaluation,
  promptVersion: "repartie-evaluate@2",
  rubricVersion: "repartie-v1",
  model: "claude-sonnet-5-5",
};

/** An evaluate() the test drives by hand: send deltas, then finish or fail. */
function controlledEvaluate() {
  let handlers: EvaluateHandlers = {};
  let resolve: (value: EvaluateDone) => void = () => undefined;
  let reject: (error: unknown) => void = () => undefined;
  const evaluate = vi.fn((_request: EvaluateRequest, h: EvaluateHandlers = {}) => {
    handlers = h;
    return new Promise<EvaluateDone>((res, rej) => {
      resolve = res;
      reject = rej;
    });
  });
  return {
    evaluate,
    delta: (text: string) => {
      act(() => handlers.onDelta?.(text));
    },
    retry: () => {
      act(() => handlers.onRetry?.());
    },
    finish: async () => {
      await act(async () => {
        resolve(done);
        await Promise.resolve();
      });
    },
    fail: async (error: unknown) => {
      await act(async () => {
        reject(error);
        await Promise.resolve();
      });
    },
  };
}

let db: TalkDatabase;
let store: DexieStore;
let dbCounter = 0;

beforeEach(() => {
  db = new TalkDatabase(`feedback-test-${String(dbCounter++)}`);
  store = new DexieStore(db);
});
afterEach(async () => {
  vi.restoreAllMocks();
  // Let the writes a test did not wait for finish before the database goes away.
  await new Promise((resolve) => setTimeout(resolve, 20));
  db.close();
  await db.delete();
});

function renderFeedback(evaluate = controlledEvaluate().evaluate, given = answer) {
  const onNext = vi.fn();
  render(
    <Feedback drill={drill} answer={given} client={{ evaluate }} store={store} onNext={onNext} />,
  );
  return { onNext };
}

async function storedAttempts() {
  return store.listAttempts();
}

test("stores the attempt at once, pending, then fills in the evaluation and its versions", async () => {
  const control = controlledEvaluate();
  renderFeedback(control.evaluate);

  await waitFor(async () => {
    expect(await storedAttempts()).toHaveLength(1);
  });
  const [pending] = await storedAttempts();
  expect(pending).toMatchObject({
    exerciseType: "flash-drill",
    itemIds: ["scenario.oui-ou-non"],
    answerText: "En retard sur quoi exactement ?",
    metrics: { latencyMs: 3000, wordsPerMinute: null },
    evaluation: null,
    promptVersion: null,
    rubricVersion: null,
    model: null,
  });

  await control.finish();
  await waitFor(async () => {
    const [evaluated] = await storedAttempts();
    expect(evaluated).toMatchObject({
      evaluation,
      promptVersion: "repartie-evaluate@2",
      rubricVersion: "repartie-v1",
      model: "claude-sonnet-5-5",
    });
  });
});

test("sends the drill, the known techniques and the measured metrics to /evaluate", () => {
  const control = controlledEvaluate();
  renderFeedback(control.evaluate);
  expect(control.evaluate).toHaveBeenCalledWith(
    {
      exerciseType: "flash-drill",
      rubricVersion: "repartie-v1",
      scenario: {
        id: "scenario.oui-ou-non",
        context: "Réunion de direction sur un projet complexe.",
        theirLine: "Réponds juste par oui ou par non : ton projet est en retard ?",
        register: "pro-assertif",
      },
      techniques: [
        {
          id: "technique.reformuler",
          name: "Reformuler",
          principle: "Redire la question avec ses mots.",
          whenToUse: ["Question floue"],
          whenToAvoid: ["Question simple"],
        },
        {
          id: "technique.silence-assume",
          name: "Silence assumé",
          principle: "Laisser un temps avant de répondre.",
          whenToUse: ["Pression"],
          whenToAvoid: ["Urgence"],
        },
      ],
      imposedTechniqueId: null,
      timeLimitSeconds: 20,
      answerMode: "text",
      answer: "En retard sur quoi exactement ?",
      metrics: { latencyMs: 3000, wordsPerMinute: null },
    },
    expect.anything(),
  );
});

test("hides the evaluation until the learner rates the answer or skips (F-61)", async () => {
  const control = controlledEvaluate();
  renderFeedback(control.evaluate);
  await control.finish();

  // ADR 0020: the rating stays folded until asked for.
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Me noter d'abord" }));
  expect(
    screen.getByRole("heading", { name: "Auto-évaluation (facultative)" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("Ferme et courtois.")).not.toBeInTheDocument();
  const submit = screen.getByRole("button", { name: "Voir mon retour" });
  expect(submit).toBeDisabled();

  for (const [criterion, score] of [
    ["Pertinence", "1"],
    ["Ton", "2"],
    ["Concision", "3"],
    ["Effet", "0"],
  ] as const) {
    const group = screen.getByRole("group", { name: criterion });
    fireEvent.click(within(group).getByRole("radio", { name: new RegExp(`^${score}`) }));
  }
  expect(submit).toBeEnabled();
  fireEvent.click(submit);

  expect(screen.getByText("Ferme et courtois.")).toBeInTheDocument();
  expect(screen.getByText("toi : 1/3", { selector: ".criterion-self" })).toBeInTheDocument();
  await waitFor(async () => {
    const [stored] = await storedAttempts();
    expect(stored?.selfEvaluation).toEqual({
      rubricVersion: "repartie-v1",
      scores: { pertinence: 1, ton: 2, concision: 3, effet: 0 },
    });
  });
});

test("shows each criterion as soon as it has streamed in (NF-01)", () => {
  const control = controlledEvaluate();
  renderFeedback(control.evaluate);
  fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));

  control.delta('{"rubricVersion":"repartie-v1","criteria":{"pertinence":{"score":2,');
  control.delta('"justification":"Répond à l\'enjeu');
  expect(screen.getByText("Pertinence", { selector: ".criterion-name" })).toBeInTheDocument();
  expect(screen.getByText("Répond à l'enjeu")).toBeInTheDocument();
  expect(screen.getByText("Évaluation en cours…")).toBeInTheDocument();
  expect(screen.queryByText("Ton", { selector: ".criterion-name" })).not.toBeInTheDocument();
});

test("starts the preview over when the evaluation restarts", () => {
  const control = controlledEvaluate();
  renderFeedback(control.evaluate);
  fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));
  control.delta('{"criteria":{"pertinence":{"score":0,"justification":"Brouillon invalide"}}');
  expect(screen.getByText("Brouillon invalide")).toBeInTheDocument();
  control.retry();
  expect(screen.queryByText("Brouillon invalide")).not.toBeInTheDocument();
});

test("the full feedback: measured Rapidité, criteria, improvement, model answers, techniques", async () => {
  const control = controlledEvaluate();
  const { onNext } = renderFeedback(control.evaluate);
  fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));
  await control.finish();

  expect(screen.getByText("Rapidité", { selector: ".criterion-name" })).toBeInTheDocument();
  expect(screen.getByText("Mesurée par l'app à partir du délai.")).toBeInTheDocument();
  expect(screen.getAllByText("3/3")).toHaveLength(3); // Rapidité, Ton, Concision
  expect(
    screen.getByText("Ajoute ta lecture du calendrier après la question."),
  ).toBeInTheDocument();
  expect(screen.getByText("En retard par rapport à quel jalon ?")).toBeInTheDocument();
  expect(screen.getByText("Silence assumé", { selector: ".tag" })).toBeInTheDocument();
  expect(screen.getByText(/Techniques repérées/).parentElement).toHaveTextContent("Reformuler");
  expect(screen.queryByText(/donnée confidentielle/)).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Défi suivant" }));
  expect(onNext).toHaveBeenCalledOnce();
});

test("warns when the evaluator flags confidential data", async () => {
  const evaluate = vi.fn(() =>
    Promise.resolve({ ...done, evaluation: { ...evaluation, privacyFlag: true } }),
  );
  renderFeedback(evaluate);
  fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));
  expect(await screen.findByText(/donnée confidentielle ou un nom réel/)).toBeInTheDocument();
});

test("a quota refusal says when it resets and keeps the attempt pending", async () => {
  const control = controlledEvaluate();
  renderFeedback(control.evaluate);
  fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));
  await control.fail(new ApiError(429, "daily_quota_exceeded", "2026-12-21"));

  expect(screen.getByRole("alert")).toHaveTextContent(
    "Quota d'évaluations du jour atteint. Il se renouvelle le 21 décembre.",
  );
  await waitFor(async () => {
    expect(await storedAttempts()).toHaveLength(1);
  });
  const [stored] = await storedAttempts();
  expect(stored?.evaluation).toBeNull();
});

test("offline, nothing is sent and the answer is kept for later", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  const control = controlledEvaluate();
  renderFeedback(control.evaluate);
  fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));

  expect(control.evaluate).not.toHaveBeenCalled();
  expect(screen.getByText(/demande une connexion réseau/)).toBeInTheDocument();
  await waitFor(async () => {
    expect(await storedAttempts()).toHaveLength(1);
  });
});

test("time out without an answer: no evaluation, no self-rating, Rapidité 0", async () => {
  const control = controlledEvaluate();
  renderFeedback(control.evaluate, {
    answerMode: "text",
    answerText: "",
    transcript: null,
    metrics: { latencyMs: null, wordsPerMinute: null },
  });

  expect(control.evaluate).not.toHaveBeenCalled();
  expect(screen.queryByText("Auto-évaluation (facultative)")).not.toBeInTheDocument();
  expect(screen.getByText(/rien à évaluer/)).toBeInTheDocument();
  expect(screen.getByText("0/3")).toBeInTheDocument();
  await waitFor(async () => {
    expect(await storedAttempts()).toHaveLength(1);
  });
});

describe("with an imposed technique", () => {
  const imposedDrill: FlashDrill = { ...drill, imposedTechniqueId: "technique.reformuler" };
  const imposedEvaluation: RepartieEvaluation = {
    ...evaluation,
    criteria: {
      ...evaluation.criteria,
      technique: { score: 3, justification: "Reformulation neutre et précise." },
    },
  };

  test("sends the technique, rates it too, and hands the evaluation over", async () => {
    const evaluate = vi.fn(() => Promise.resolve({ ...done, evaluation: imposedEvaluation }));
    const onEvaluated = vi.fn();
    render(
      <Feedback
        drill={imposedDrill}
        answer={answer}
        client={{ evaluate }}
        store={store}
        onNext={vi.fn()}
        onEvaluated={onEvaluated}
      />,
    );
    expect(evaluate).toHaveBeenCalledWith(
      expect.objectContaining({ imposedTechniqueId: "technique.reformuler" }),
      expect.anything(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Me noter d'abord" }));
    expect(screen.getByRole("group", { name: "Technique" })).toBeInTheDocument();
    await waitFor(() => {
      expect(onEvaluated).toHaveBeenCalledWith(imposedEvaluation, expect.any(Date));
    });
    await waitFor(async () => {
      const [stored] = await storedAttempts();
      expect(stored?.itemIds).toEqual(["scenario.oui-ou-non", "technique.reformuler"]);
      expect(stored?.prompt.instruction).toBe(
        "Objectif : appliquer « Reformuler » en moins de 20 secondes.",
      );
    });
  });
});

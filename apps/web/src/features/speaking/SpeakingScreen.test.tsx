import { type ReviewState, type Reviews, createReviews } from "@talk/engine";
import type {
  AttemptUpdate,
  CorpusEntry,
  EvaluateDone,
  NewAttempt,
  StructurationEvaluation,
  Transcript,
} from "@talk/shared";
import { ASSESSMENT_CONSTRAINT } from "@talk/shared";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import type { ApiClient } from "../../api/client.ts";
import { framework } from "../catalogue/framework-fixture.ts";
import { SpeakingScreen, type SpeakingScreenProps } from "./SpeakingScreen.tsx";

class FakeMediaRecorder extends EventTarget {
  static isTypeSupported = () => true;
  state: "inactive" | "recording" = "inactive";
  mimeType = "audio/webm";
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    const data = Object.assign(new Event("dataavailable"), {
      data: new Blob([new Uint8Array([1])], { type: "audio/webm" }),
    });
    this.dispatchEvent(data);
    this.dispatchEvent(new Event("stop"));
  }
}

const topic = (slug: string, question: string): CorpusEntry => ({
  id: `topic.${slug}`,
  kind: "topic",
  module: "structuration",
  level: 1,
  version: 1,
  status: "validated",
  validatedBy: "agent",
  validatedAt: "2026-12-23",
  sources: [],
  question,
  theme: "essai",
  body: "",
});
const corpus = [topic("un", "Premier sujet ?"), topic("deux", "Second sujet ?")];

const spoken: Transcript = {
  text: "Oui, parce que.",
  words: [{ word: "Oui,", startMs: 200, endMs: 2200 }],
  durationMs: null,
  language: "fr",
};

const grade = (score: number) => ({ score, justification: `Note ${String(score)}.` });
const evaluation: StructurationEvaluation = {
  rubricVersion: "structuration-v1",
  criteria: { cadre: grade(2), clarte: grade(2), appuis: grade(1), enchainements: grade(2) },
  concision: grade(3),
  breakdown: Object.fromEntries(framework.steps.map(({ key }, i) => [key, i === 0 ? "Oui" : null])),
  improvement: "Ajoute un exemple.",
  restructured: "Oui, et voici pourquoi.",
  privacyFlag: false,
};
const done: EvaluateDone = {
  evaluation,
  promptVersion: "structuration-evaluate@1",
  rubricVersion: "structuration-v1",
  model: "claude-sonnet-5-5",
};

let reviews: Reviews;
let presented: ReviewState[];
beforeAll(async () => {
  reviews = await createReviews();
  const at = new Date("2026-12-23T08:00:00Z");
  presented = [
    reviews.recordReview(
      reviews.newReviewState({ itemId: framework.id, cardType: "framework-steps", now: at }),
      "good",
      at,
    ),
  ];
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: () => Promise.resolve({ getTracks: () => [] }) },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

async function renderSpeaking(props: Partial<SpeakingScreenProps> = {}) {
  const saved: NewAttempt[] = [];
  const updates: AttemptUpdate[] = [];
  const transcribe = vi.fn(() => Promise.resolve(spoken));
  const evaluate = vi.fn<ApiClient["evaluate"]>(() => Promise.resolve(done));
  const onProduction = vi.fn();
  render(
    <SpeakingScreen
      corpus={corpus}
      frameworks={[framework]}
      states={presented}
      level={1}
      answerMode="text"
      onAnswerModeChange={() => undefined}
      store={{
        addAttempt: (attempt) => {
          saved.push(attempt);
          return Promise.resolve(attempt as never);
        },
        listAttempts: () => Promise.resolve([]),
        updateAttempt: (_id, changes) => {
          updates.push(changes);
          return Promise.resolve({} as never);
        },
      }}
      client={{ transcribe, evaluate }}
      onProduction={onProduction}
      random={() => 0}
      // The fake timers also drive Date, so the screen's clock follows them.
      now={() => Date.now()}
      {...props}
    />,
  );
  await advance(0);
  return { saved, updates, transcribe, evaluate, onProduction };
}

async function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
  await advance(0);
}

test("opens only once the framework has been presented", async () => {
  await renderSpeaking({ states: [] });
  expect(screen.getByText(/Disponible dès que le cadre Trois temps/)).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("still draws a topic when the history cannot be read", async () => {
  await renderSpeaking({
    store: {
      addAttempt: () => Promise.reject(new Error("closed")),
      listAttempts: () => Promise.reject(new Error("closed")),
      updateAttempt: () => Promise.reject(new Error("closed")),
    },
  });
  await click("Lancer la prise de parole");
  expect(screen.getByText("Premier sujet ?")).toBeInTheDocument();
});

describe("in writing", () => {
  test("names the objective, shows the topic on start, and records the talk", async () => {
    const { saved } = await renderSpeaking();
    expect(
      screen.getByText(
        "Objectif : structurer ta réponse avec Trois temps, en 3 minutes à l'écrit.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Premier sujet ?")).not.toBeInTheDocument();

    await click("Lancer la prise de parole");
    expect(screen.getByText("Premier sujet ?")).toBeInTheDocument();
    await advance(5000);
    expect(screen.getByRole("timer")).toHaveTextContent("2:55");
    fireEvent.change(screen.getByRole("textbox", { name: "Ta prise de parole" }), {
      target: { value: " Je pars tôt. " },
    });
    await advance(1000);
    await click("Valider");

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      exerciseType: "speaking",
      itemIds: ["topic.un", "framework.trois-temps"],
      answerMode: "text",
      answerText: "Je pars tôt.",
      evaluation: null,
      metrics: { durationMs: 6000, targetMs: 180_000, cutAtLimit: false, latencyMs: 5000 },
    });
    expect(screen.getByText("Prise de parole enregistrée.")).toBeInTheDocument();
    // The next talk takes the other topic.
    await click("Voir mon retour");
    await click("Nouvelle prise de parole");
    await click("Lancer la prise de parole");
    expect(screen.getByText("Second sujet ?")).toBeInTheDocument();
  });

  test("records what was typed when the 3 minutes are up", async () => {
    const { saved } = await renderSpeaking();
    await click("Lancer la prise de parole");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Début" } });
    await advance(180_000);
    expect(saved[0]).toMatchObject({
      answerText: "Début",
      metrics: { durationMs: 180_000, cutAtLimit: true },
    });
  });

  test("records nothing without an answer", async () => {
    const { saved } = await renderSpeaking();
    await click("Lancer la prise de parole");
    await advance(180_000);
    expect(saved).toHaveLength(0);
    expect(screen.getByRole("status")).toHaveTextContent("rien n'est enregistré");
  });
});

describe("aloud", () => {
  test("signals the time aimed at, lets the transcript be corrected, then records", async () => {
    const { saved } = await renderSpeaking({ answerMode: "voice" });
    await click("Lancer la prise de parole");
    await advance(59_000);
    expect(screen.queryByText("Temps visé atteint : conclus.")).not.toBeInTheDocument();
    await advance(11_000);
    expect(screen.getByText("Temps visé atteint : conclus.")).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("+10 s");
    await click("J'ai fini");

    const field = screen.getByRole("textbox", { name: /Transcription/ });
    expect(field).toHaveValue("Oui, parce que.");
    fireEvent.change(field, { target: { value: "Oui, car." } });
    expect(saved).toHaveLength(0);
    await click("Valider la réponse");
    expect(saved[0]).toMatchObject({
      answerMode: "voice",
      answerText: "Oui, car.",
      transcript: spoken,
      metrics: { durationMs: 70_000, targetMs: 60_000, cutAtLimit: false },
    });
    expect(screen.getByText(/70 s pour 60 s visées/)).toBeInTheDocument();
  });

  test("stops the recording at 150 % of the time aimed at", async () => {
    const { saved, transcribe } = await renderSpeaking({ answerMode: "voice" });
    await click("Lancer la prise de parole");
    await advance(90_000);
    expect(transcribe).toHaveBeenCalledOnce();
    await click("Valider la réponse");
    expect(saved[0]).toMatchObject({ metrics: { durationMs: 90_000, cutAtLimit: true } });
    expect(screen.getByText(/coupée à la limite/)).toBeInTheDocument();
  });

  test("a failed transcription keeps the recording to try again", async () => {
    const transcribe = vi
      .fn(() => Promise.resolve(spoken))
      .mockRejectedValueOnce(new Error("network"));
    await renderSpeaking({ answerMode: "voice", client: { transcribe, evaluate: vi.fn() } });
    await click("Lancer la prise de parole");
    await advance(10_000);
    await click("J'ai fini");
    expect(screen.getByRole("alert")).toHaveTextContent("La transcription a échoué.");
    await click("Réessayer la transcription");
    expect(transcribe).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("textbox", { name: /Transcription/ })).toHaveValue("Oui, parce que.");
  });
});

describe("feedback (F-60, F-61)", () => {
  async function answerAloud(forMs: number, props: Partial<SpeakingScreenProps> = {}) {
    const rendered = await renderSpeaking({ answerMode: "voice", ...props });
    await click("Lancer la prise de parole");
    await advance(forMs);
    await click("J'ai fini");
    await click("Valider la réponse");
    return rendered;
  }

  test("sends the framework, the topic and the measures, then shows the feedback", async () => {
    const { evaluate, updates, onProduction } = await answerAloud(40_000);
    expect(evaluate.mock.calls[0]?.[0]).toMatchObject({
      exerciseType: "speaking",
      framework: { id: framework.id, steps: framework.steps },
      topic: { id: "topic.un", question: "Premier sujet ?" },
      answer: "Oui, parce que.",
      metrics: { durationMs: 40_000, targetMs: 60_000 },
    });
    await click("Voir mon retour");
    expect(screen.getByText("« Oui »")).toBeInTheDocument();
    expect(screen.getAllByText("Absente")).toHaveLength(framework.steps.length - 1);
    expect(screen.getByText("Ajoute un exemple.")).toBeInTheDocument();
    expect(screen.getByText("Oui, et voici pourquoi.")).toBeInTheDocument();
    expect(screen.getByText("Note 3.")).toBeInTheDocument();
    expect(updates).toContainEqual(expect.objectContaining({ evaluation }));
    expect(onProduction).toHaveBeenCalledExactlyOnceWith(
      framework.id,
      "framework-steps",
      true,
      expect.any(Date),
    );
  });

  test("the evaluation can be marked unfair and unmarked (F-62)", async () => {
    const { updates } = await answerAloud(10_000);
    await click("Voir mon retour");
    await click("Injuste");
    await click("Injuste");
    expect(updates.filter((u) => "disputed" in u)).toEqual([
      { disputed: true },
      { disputed: false },
    ]);
  });

  test("caps concision when the time aimed at is passed, and keeps Claude's grade", async () => {
    const { updates } = await answerAloud(70_000);
    await click("Voir mon retour");
    expect(
      screen.getByText("Note 3. Ramenée à 1 : le temps visé est dépassé."),
    ).toBeInTheDocument();
    expect(updates).toContainEqual(expect.objectContaining({ evaluation }));
  });

  test("stores the optional self-evaluation given before the feedback", async () => {
    const { updates } = await answerAloud(10_000);
    await click("Me noter d'abord");
    for (const group of screen.getAllByRole("group")) {
      fireEvent.click(within(group).getByRole("radio", { name: "2 Bien" }));
    }
    await click("Voir mon retour");
    expect(screen.getAllByText("toi : 2/3")).toHaveLength(5);
    expect(updates).toContainEqual({
      selfEvaluation: {
        rubricVersion: "structuration-v1",
        scores: { cadre: 2, clarte: 2, appuis: 2, concision: 2, enchainements: 2 },
      },
    });
  });

  test("keeps the talk when the evaluation fails", async () => {
    const evaluate = vi.fn(() => Promise.reject(new Error("network")));
    const { saved } = await answerAloud(10_000, {
      client: { transcribe: () => Promise.resolve(spoken), evaluate },
    });
    await click("Voir mon retour");
    expect(screen.getByRole("alert")).toHaveTextContent("Ta réponse est gardée sur l'appareil.");
    expect(saved).toHaveLength(1);
  });

  test("aims at 30 s after five talks averaging 2", async () => {
    const past = {
      exerciseType: "speaking",
      itemIds: ["topic.deux", framework.id],
      answerMode: "voice",
      metrics: { durationMs: 50_000, targetMs: 60_000, cutAtLimit: false },
      prompt: { situation: "", instruction: "", constraints: [] },
      evaluation: { ...evaluation, criteria: { ...evaluation.criteria, appuis: grade(2) } },
    };
    await renderSpeaking({
      answerMode: "voice",
      store: {
        addAttempt: (attempt) => Promise.resolve(attempt as never),
        listAttempts: () => Promise.resolve(Array.from({ length: 5 }, () => past) as never),
        updateAttempt: () => Promise.resolve({} as never),
      },
    });
    expect(screen.getByText(/en 30 secondes à l'oral/)).toBeInTheDocument();
  });

  test("keeps 60 s when those talks were made in a test", async () => {
    const past = {
      exerciseType: "speaking",
      itemIds: ["topic.deux", framework.id],
      answerMode: "voice",
      metrics: { durationMs: 50_000, targetMs: 60_000, cutAtLimit: false },
      prompt: { situation: "", instruction: "", constraints: [ASSESSMENT_CONSTRAINT] },
      evaluation: { ...evaluation, criteria: { ...evaluation.criteria, appuis: grade(2) } },
    };
    await renderSpeaking({
      answerMode: "voice",
      store: {
        addAttempt: (attempt) => Promise.resolve(attempt as never),
        listAttempts: () => Promise.resolve(Array.from({ length: 5 }, () => past) as never),
        updateAttempt: () => Promise.resolve({} as never),
      },
    });
    expect(screen.getByText(/en 60 secondes à l'oral/)).toBeInTheDocument();
  });
});

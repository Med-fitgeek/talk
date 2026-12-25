import type { CorpusEntry, NewAttempt, Transcript } from "@talk/shared";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { framework } from "../catalogue/framework-fixture.ts";
import { DrillScreen, type DrillScreenProps } from "./DrillScreen.tsx";

class FakeMediaRecorder extends EventTarget {
  static isTypeSupported = () => true;
  static stops = 0;
  state: "inactive" | "recording" = "inactive";
  mimeType = "audio/webm";
  start() {
    this.state = "recording";
  }
  stop() {
    FakeMediaRecorder.stops += 1;
    this.state = "inactive";
    const data = Object.assign(new Event("dataavailable"), {
      data: new Blob([new Uint8Array([1])], { type: "audio/webm" }),
    });
    this.dispatchEvent(data);
    this.dispatchEvent(new Event("stop"));
  }
}

function scenario(slug: string, theirLine: string): CorpusEntry {
  return {
    id: `scenario.${slug}`,
    kind: "scenario",
    module: "repartie",
    level: 1,
    version: 1,
    status: "validated",
    sources: [],
    register: "pro-assertif",
    context: "Réunion de direction sur un projet complexe.",
    theirLine,
    suggestedTechniques: [],
    body: "",
  };
}

const corpus = [
  scenario("oui-ou-non", "Réponds juste par oui ou par non : ton projet est en retard ?"),
  scenario("trop-lent", "Ton équipe est vraiment trop lente."),
];

/** Microphone level the fake analyser reports (RMS); tests raise it when "speech" starts. */
let micLevel = 0.002;

class FakeAudioContext {
  resume() {
    return Promise.resolve();
  }
  close() {
    return Promise.resolve();
  }
  createMediaStreamSource() {
    return { connect: () => undefined, disconnect: () => undefined };
  }
  createAnalyser() {
    return {
      fftSize: 1024,
      getFloatTimeDomainData(buffer: Float32Array) {
        // A square wave of amplitude micLevel has an RMS of micLevel.
        buffer.forEach((_, i) => (buffer[i] = i % 2 === 0 ? micLevel : -micLevel));
      },
    };
  }
}

// The fake timers also drive Date, so the drill's clock follows them.
const now = () => Date.now();

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function transcript(words: [string, number, number][]): Transcript {
  return {
    text: words.map(([word]) => word).join(" "),
    words: words.map(([word, startMs, endMs]) => ({ word, startMs, endMs })),
    durationMs: null,
    language: "fr",
  };
}

/** An evaluation that never arrives: these tests cover the drill, Feedback.test.tsx the rest. */
const pendingEvaluate = () => new Promise<never>(() => undefined);
const store = {
  addAttempt: vi.fn((attempt: NewAttempt) =>
    Promise.resolve({
      ...attempt,
      id: "00000000-0000-4000-8000-000000000001",
      profileId: "00000000-0000-4000-8000-000000000002",
      createdAt: new Date(0),
      updatedAt: new Date(0),
    }),
  ),
  updateAttempt: vi.fn(),
};

function renderDrill(props: Partial<DrillScreenProps> = {}) {
  const onAnswerModeChange = vi.fn();
  const { unmount } = render(
    <DrillScreen
      corpus={corpus}
      level={1}
      answerMode="text"
      onAnswerModeChange={onAnswerModeChange}
      random={() => 0}
      now={now}
      client={{ transcribe: vi.fn(), evaluate: pendingEvaluate }}
      store={store}
      {...props}
    />,
  );
  return { onAnswerModeChange, unmount };
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
}

beforeEach(() => {
  micLevel = 0.002;
  FakeMediaRecorder.stops = 0;
  vi.useFakeTimers({ now: 0 });
  vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
  vi.stubGlobal("AudioContext", FakeAudioContext);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: () => Promise.resolve({ getTracks: () => [] }) },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("written answer", () => {
  test("shows the objective, register and context, and hides the line until the start", () => {
    renderDrill();
    expect(
      screen.getByText("Objectif : répondre à la réplique en moins de 20 secondes."),
    ).toBeInTheDocument();
    expect(screen.getByText("Pro assertif")).toBeInTheDocument();
    expect(screen.getByText("Réunion de direction sur un projet complexe.")).toBeInTheDocument();
    expect(screen.queryByText(/ton projet est en retard/)).not.toBeInTheDocument();
  });

  test("reading before the start costs no time: no chrono, and latency starts at the line", async () => {
    renderDrill();
    await advance(60_000);
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
    await click("Lancer le défi");
    await advance(1000);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Non" } });
    await click("Valider");
    await click("Voir mon retour");
    expect(screen.getByText("1,0 s")).toBeInTheDocument();
  });

  test("measures latency to the first keystroke and shows the answer", async () => {
    renderDrill();
    await click("Lancer le défi");
    expect(screen.getByText(/ton projet est en retard/)).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("20 s");
    // F-05: the free-text field carries the privacy reminder.
    expect(screen.getByRole("textbox", { name: "Ta réponse" })).toHaveAccessibleDescription(
      /Ni donnée confidentielle ni nom réel/,
    );

    await advance(2500);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "C" } });
    await advance(3000);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "C'est plus nuancé que ça." },
    });
    expect(screen.getByRole("timer")).toHaveTextContent("15 s");
    await click("Valider");
    await click("Voir mon retour");

    expect(screen.getByRole("heading", { name: "Ton retour" })).toBeInTheDocument();
    expect(screen.getByText("C'est plus nuancé que ça.")).toBeInTheDocument();
    expect(screen.getByText("2,5 s")).toBeInTheDocument();
    expect(screen.queryByText("Débit")).not.toBeInTheDocument();
  });

  test("the chrono ends the drill and keeps what was typed", async () => {
    renderDrill();
    await click("Lancer le défi");
    await advance(4000);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Pas tout à fait" } });
    await advance(16_000);
    await click("Voir mon retour");

    expect(screen.getByRole("heading", { name: "Ton retour" })).toBeInTheDocument();
    expect(screen.getByText("Pas tout à fait")).toBeInTheDocument();
    expect(screen.getByText("4,0 s")).toBeInTheDocument();
  });

  test("time running out with nothing typed records no answer and no latency", async () => {
    renderDrill();
    await click("Lancer le défi");
    await advance(20_000);
    expect(screen.getByText(/Temps écoulé sans réponse/)).toBeInTheDocument();
    expect(screen.getByText("non mesuré")).toBeInTheDocument();
  });
});

describe("oral answer", () => {
  test("the chrono stops the recording; latency and rate start at the detected speech", async () => {
    // Whisper stretches the first word over the silence before it (research note voix-2026-12).
    const transcribe = vi.fn(() =>
      Promise.resolve(
        transcript([
          ["Je", 0, 2000],
          ["comprends", 2000, 2600],
          ["ta", 2600, 2800],
          ["question", 2800, 3800],
        ]),
      ),
    );
    renderDrill({ answerMode: "voice", client: { transcribe, evaluate: pendingEvaluate } });
    await click("Lancer le défi");
    expect(screen.getByText("Enregistrement en cours : réponds à voix haute.")).toBeInTheDocument();

    // The level is read every 20 ms: speech starts on the 1800 ms reading.
    await advance(1780);
    micLevel = 0.2;
    await advance(18_220);
    expect(FakeMediaRecorder.stops).toBe(1);
    expect(transcribe).toHaveBeenCalledWith(expect.any(Blob));

    // F-12: the transcript can be corrected before it is kept.
    const field = screen.getByRole("textbox", { name: /Transcription/ });
    expect(field).toHaveValue("Je comprends ta question");
    expect(field).toHaveAccessibleDescription(/Ni donnée confidentielle ni nom réel/);
    fireEvent.change(field, { target: { value: "Je comprends ta question." } });
    await click("Valider la réponse");
    await click("Voir mon retour");

    expect(screen.getByText("Je comprends ta question.")).toBeInTheDocument();
    expect(screen.getByText("1,8 s")).toBeInTheDocument();
    // 4 words from the onset at 1.8 s to the end of the last word at 3.8 s.
    expect(screen.getByText("120 mots par minute")).toBeInTheDocument();
  });

  test("without a detected start of speech, latency and rate are not measured", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const transcribe = vi.fn(() => Promise.resolve(transcript([["Non", 0, 1300]])));
    renderDrill({ answerMode: "voice", client: { transcribe, evaluate: pendingEvaluate } });
    await click("Lancer le défi");
    await advance(20_000);
    await click("Valider la réponse");
    await click("Voir mon retour");
    // Latency, rate, and the Rapidité score that depends on them.
    expect(screen.getAllByText("non mesuré")).toHaveLength(3);
  });

  test("can be stopped before the chrono ends", async () => {
    const transcribe = vi.fn(() => Promise.resolve(transcript([["Non", 900, 1300]])));
    renderDrill({ answerMode: "voice", client: { transcribe, evaluate: pendingEvaluate } });
    await click("Lancer le défi");
    await advance(3000);
    await click("J'ai fini");
    expect(transcribe).toHaveBeenCalledOnce();
    expect(screen.getByRole("textbox")).toHaveValue("Non");
    await advance(20_000);
    expect(FakeMediaRecorder.stops).toBe(1);
  });

  test("silence until the end records no answer", async () => {
    const transcribe = vi.fn(() => Promise.resolve(transcript([])));
    renderDrill({ answerMode: "voice", client: { transcribe, evaluate: pendingEvaluate } });
    await click("Lancer le défi");
    await advance(20_000);
    expect(screen.getByText(/Temps écoulé sans réponse/)).toBeInTheDocument();
  });

  test("a failed transcription says so and offers the next drill", async () => {
    const transcribe = vi.fn(() => Promise.reject(new Error("network")));
    renderDrill({ answerMode: "voice", client: { transcribe, evaluate: pendingEvaluate } });
    await click("Lancer le défi");
    await advance(20_000);
    expect(screen.getByRole("alert")).toHaveTextContent("La transcription a échoué.");
    await click("Défi suivant");
    expect(screen.getByRole("button", { name: "Lancer le défi" })).toBeInTheDocument();
  });

  test("quitting while recording sends nothing to transcribe", async () => {
    const transcribe = vi.fn(() => Promise.reject(new Error("unused")));
    const { unmount } = renderDrill({
      answerMode: "voice",
      client: { transcribe, evaluate: pendingEvaluate },
    });
    await click("Lancer le défi");
    unmount();
    await advance(1000);
    expect(transcribe).not.toHaveBeenCalled();
  });

  test("offline, voice is unavailable and the drill falls back to writing", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    renderDrill({ answerMode: "voice" });
    expect(screen.getByRole("button", { name: "Répondre : à l'écrit (changer)" })).toBeDisabled();
    expect(screen.getByText(/demande une connexion réseau/)).toBeInTheDocument();
  });
});

test("choosing a mode reports it so the profile keeps it as default (F-10)", () => {
  const { onAnswerModeChange } = renderDrill({ answerMode: "voice" });
  fireEvent.click(screen.getByRole("button", { name: "Répondre : à l'oral (changer)" }));
  // Changed at once, without waiting for the profile to be saved.
  expect(screen.getByRole("button", { name: "Répondre : à l'écrit (changer)" })).toBeEnabled();
  expect(onAnswerModeChange).toHaveBeenCalledWith("text");
});

test("the next drill brings a different situation", async () => {
  renderDrill();
  await click("Lancer le défi");
  await advance(20_000);
  await click("Défi suivant");
  await click("Lancer le défi");
  expect(screen.getByText("Ton équipe est vraiment trop lente.")).toBeInTheDocument();
});

test("a drill with an imposed technique names it, and its evaluation counts as a production", async () => {
  const withTechnique: CorpusEntry[] = [
    {
      ...scenario("oui-ou-non", "Réponds juste par oui ou par non : ton projet est en retard ?"),
      suggestedTechniques: ["technique.reformuler"],
    } as CorpusEntry,
    {
      id: "technique.reformuler",
      kind: "technique",
      order: 1,
      module: "repartie",
      level: 1,
      version: 1,
      status: "validated",
      validatedBy: "user",
      validatedAt: "2026-12-17",
      sources: [],
      name: "Reformuler",
      principle: "P",
      whenToUse: ["Q"],
      whenToAvoid: ["J"],
      examples: [],
      body: "",
    },
  ];
  const evaluate = vi.fn(() =>
    Promise.resolve({
      evaluation: {
        rubricVersion: "repartie-v1" as const,
        criteria: {
          pertinence: { score: 2, justification: "J" },
          ton: { score: 2, justification: "J" },
          concision: { score: 2, justification: "J" },
          effet: { score: 2, justification: "J" },
          technique: { score: 2, justification: "J" },
        },
        detectedTechniques: ["technique.reformuler"],
        improvement: "I",
        modelAnswers: [
          { technique: "technique.reformuler", text: "A" },
          { technique: "technique.reformuler", text: "B" },
        ],
        privacyFlag: false,
      },
      promptVersion: "repartie-evaluate@2",
      rubricVersion: "repartie-v1",
      model: "claude-sonnet-5-5",
    }),
  );
  const onTechniqueProduction = vi.fn();
  renderDrill({
    corpus: withTechnique,
    imposableTechniqueIds: ["technique.reformuler"],
    onTechniqueProduction,
    client: { transcribe: vi.fn(), evaluate },
  });
  expect(
    screen.getByText("Objectif : appliquer « Reformuler » en moins de 20 secondes."),
  ).toBeInTheDocument();
  await click("Lancer le défi");
  expect(screen.getByText("Technique imposée : Reformuler")).toBeInTheDocument();
  await advance(2000);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Tu parles de quel délai ?" } });
  await click("Valider");
  expect(onTechniqueProduction).toHaveBeenCalledWith(
    "technique.reformuler",
    true,
    expect.any(Date),
  );
});

test("a technique opened by its framework asks for a short answer along its steps (F-32)", () => {
  const express = {
    id: "technique.express",
    kind: "technique",
    module: "repartie",
    level: 2,
    status: "validated",
    name: "Express",
    requires: framework.id,
    examples: [],
  } as unknown as CorpusEntry;
  renderDrill({
    corpus: [
      { ...scenario("avis", "Ton avis ?"), suggestedTechniques: [express.id] } as CorpusEntry,
      express,
      framework,
    ],
    imposableTechniqueIds: [express.id],
    unlockedTechniqueIds: new Set([express.id]),
  });
  expect(
    screen.getByText(
      "Objectif : répondre en Trois temps court (Départ, Détour, Arrivée) en moins de 20 secondes.",
    ),
  ).toBeInTheDocument();
});

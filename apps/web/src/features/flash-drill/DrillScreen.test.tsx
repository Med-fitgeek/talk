import type { CorpusEntry, Transcript } from "@talk/shared";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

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

let clock = 0;
const now = () => clock;

/** Moves both the drill's clock and the fake timers forward. */
async function advance(ms: number) {
  clock += ms;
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

function renderDrill(props: Partial<DrillScreenProps> = {}) {
  const onAnswerModeChange = vi.fn();
  render(
    <DrillScreen
      corpus={corpus}
      level={1}
      answerMode="text"
      onAnswerModeChange={onAnswerModeChange}
      random={() => 0}
      now={now}
      client={{ transcribe: vi.fn() }}
      {...props}
    />,
  );
  return { onAnswerModeChange };
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
}

beforeEach(() => {
  clock = 0;
  FakeMediaRecorder.stops = 0;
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
  vi.restoreAllMocks();
});

describe("written answer", () => {
  test("states the objective and register, then hides the situation until the drill starts", () => {
    renderDrill();
    expect(
      screen.getByText("Objectif : répondre à la réplique en moins de 20 secondes."),
    ).toBeInTheDocument();
    expect(screen.getByText("Pro assertif")).toBeInTheDocument();
    expect(screen.queryByText(/ton projet est en retard/)).not.toBeInTheDocument();
  });

  test("measures latency to the first keystroke and shows the answer", async () => {
    renderDrill();
    await click("Lancer le drill");
    expect(screen.getByText(/ton projet est en retard/)).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("20 s");

    await advance(2500);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "C" } });
    await advance(3000);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "C'est plus nuancé que ça." },
    });
    expect(screen.getByRole("timer")).toHaveTextContent("15 s");
    await click("Valider");

    expect(screen.getByRole("heading", { name: "Résultat du drill" })).toBeInTheDocument();
    expect(screen.getByText("C'est plus nuancé que ça.")).toBeInTheDocument();
    expect(screen.getByText("2,5 s")).toBeInTheDocument();
    expect(screen.queryByText("Débit")).not.toBeInTheDocument();
  });

  test("the chrono ends the drill and keeps what was typed", async () => {
    renderDrill();
    await click("Lancer le drill");
    await advance(4000);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Pas tout à fait" } });
    await advance(16_000);

    expect(screen.getByRole("heading", { name: "Résultat du drill" })).toBeInTheDocument();
    expect(screen.getByText("Pas tout à fait")).toBeInTheDocument();
    expect(screen.getByText("4,0 s")).toBeInTheDocument();
  });

  test("time running out with nothing typed records no answer and no latency", async () => {
    renderDrill();
    await click("Lancer le drill");
    await advance(20_000);
    expect(screen.getByText("Temps écoulé sans réponse.")).toBeInTheDocument();
    expect(screen.getByText("non mesuré")).toBeInTheDocument();
  });
});

describe("oral answer", () => {
  test("the chrono stops the recording; latency and rate come from the word timestamps", async () => {
    const transcribe = vi.fn(() =>
      Promise.resolve(
        transcript([
          ["Je", 1800, 2000],
          ["comprends", 2000, 2600],
          ["ta", 2600, 2800],
          ["question", 2800, 3800],
        ]),
      ),
    );
    renderDrill({ answerMode: "voice", client: { transcribe } });
    await click("Lancer le drill");
    expect(screen.getByText("Enregistrement en cours : réponds à voix haute.")).toBeInTheDocument();

    await advance(20_000);
    expect(FakeMediaRecorder.stops).toBe(1);
    expect(transcribe).toHaveBeenCalledWith(expect.any(Blob));

    // F-12: the transcript can be corrected before it is kept.
    const field = screen.getByRole("textbox", { name: /Transcription/ });
    expect(field).toHaveValue("Je comprends ta question");
    fireEvent.change(field, { target: { value: "Je comprends ta question." } });
    await click("Valider la réponse");

    expect(screen.getByText("Je comprends ta question.")).toBeInTheDocument();
    expect(screen.getByText("1,8 s")).toBeInTheDocument();
    // 4 words over 2 s of speech.
    expect(screen.getByText("120 mots par minute")).toBeInTheDocument();
  });

  test("can be stopped before the chrono ends", async () => {
    const transcribe = vi.fn(() => Promise.resolve(transcript([["Non", 900, 1300]])));
    renderDrill({ answerMode: "voice", client: { transcribe } });
    await click("Lancer le drill");
    await advance(3000);
    await click("J'ai fini");
    expect(transcribe).toHaveBeenCalledOnce();
    expect(screen.getByRole("textbox")).toHaveValue("Non");
    await advance(20_000);
    expect(FakeMediaRecorder.stops).toBe(1);
  });

  test("silence until the end records no answer", async () => {
    const transcribe = vi.fn(() => Promise.resolve(transcript([])));
    renderDrill({ answerMode: "voice", client: { transcribe } });
    await click("Lancer le drill");
    await advance(20_000);
    expect(screen.getByText("Temps écoulé sans réponse.")).toBeInTheDocument();
  });

  test("a failed transcription says so and offers the next drill", async () => {
    const transcribe = vi.fn(() => Promise.reject(new Error("network")));
    renderDrill({ answerMode: "voice", client: { transcribe } });
    await click("Lancer le drill");
    await advance(20_000);
    expect(screen.getByRole("alert")).toHaveTextContent("La transcription a échoué.");
    await click("Drill suivant");
    expect(screen.getByRole("button", { name: "Lancer le drill" })).toBeInTheDocument();
  });

  test("offline, voice is unavailable and the drill falls back to writing", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    renderDrill({ answerMode: "voice" });
    expect(screen.getByRole("radio", { name: "À l'oral" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "À l'écrit" })).toBeChecked();
    expect(screen.getByText(/demande une connexion réseau/)).toBeInTheDocument();
  });
});

test("choosing a mode reports it so the profile keeps it as default (F-10)", () => {
  const { onAnswerModeChange } = renderDrill({ answerMode: "voice" });
  fireEvent.click(screen.getByRole("radio", { name: "À l'écrit" }));
  // Checked at once, without waiting for the profile to be saved.
  expect(screen.getByRole("radio", { name: "À l'écrit" })).toBeChecked();
  expect(onAnswerModeChange).toHaveBeenCalledWith("text");
});

test("the next drill brings a different situation", async () => {
  renderDrill();
  await click("Lancer le drill");
  await advance(20_000);
  await click("Drill suivant");
  await click("Lancer le drill");
  expect(screen.getByText("Ton équipe est vraiment trop lente.")).toBeInTheDocument();
});

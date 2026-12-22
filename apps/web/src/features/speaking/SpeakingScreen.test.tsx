import { type ReviewState, type Reviews, createReviews } from "@talk/engine";
import type { CorpusEntry, NewAttempt, Transcript } from "@talk/shared";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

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
  const transcribe = vi.fn(() => Promise.resolve(spoken));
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
      }}
      client={{ transcribe }}
      random={() => 0}
      // The fake timers also drive Date, so the screen's clock follows them.
      now={() => Date.now()}
      {...props}
    />,
  );
  await advance(0);
  return { saved, transcribe };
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
    await click("Enregistrer");

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      exerciseType: "speaking",
      itemIds: ["topic.un", "framework.trois-temps"],
      answerMode: "text",
      answerText: "Je pars tôt.",
      evaluation: null,
      metrics: { durationMs: 6000, targetMs: 180_000, cutAtLimit: false, latencyMs: 5000 },
    });
    expect(screen.getByRole("status")).toHaveTextContent("Prise de parole enregistrée.");
    // The next talk takes the other topic.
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
    await click("Enregistrer");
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
    await click("Enregistrer");
    expect(saved[0]).toMatchObject({ metrics: { durationMs: 90_000, cutAtLimit: true } });
    expect(screen.getByText(/coupée à la limite/)).toBeInTheDocument();
  });

  test("a failed transcription keeps the recording to try again", async () => {
    const transcribe = vi
      .fn(() => Promise.resolve(spoken))
      .mockRejectedValueOnce(new Error("network"));
    await renderSpeaking({ answerMode: "voice", client: { transcribe } });
    await click("Lancer la prise de parole");
    await advance(10_000);
    await click("J'ai fini");
    expect(screen.getByRole("alert")).toHaveTextContent("La transcription a échoué.");
    await click("Réessayer la transcription");
    expect(transcribe).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("textbox", { name: /Transcription/ })).toHaveValue("Oui, parce que.");
  });
});

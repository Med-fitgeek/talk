import type { CorpusEntry, NewAttempt } from "@talk/shared";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { JouteScreen, type JouteScreenProps } from "./JouteScreen.tsx";

/** 90 characters: 6 s to read it (ADR 0014). */
const line = "Encore un retard ? ".padEnd(90, "a");

const corpus = [
  {
    id: "persona.client",
    kind: "persona",
    module: "repartie",
    level: 1,
    status: "validated",
    register: "pro-assertif",
    setting: "travail",
    name: "Client",
    role: "Un client sceptique.",
    openingLines: [line],
  } as unknown as CorpusEntry,
];

class Utterance {
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
}
let spoken: Utterance[] = [];

const now = () => Date.now();

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
}

const addAttempt = vi.fn((attempt: NewAttempt) =>
  Promise.resolve({
    ...attempt,
    id: "00000000-0000-4000-8000-000000000001",
    profileId: "00000000-0000-4000-8000-000000000002",
    createdAt: new Date(0),
    updatedAt: new Date(0),
  }),
);

async function start(props: Partial<JouteScreenProps> = {}) {
  render(
    <JouteScreen
      corpus={corpus}
      level={1}
      techniques={[]}
      answerMode="text"
      onAnswerModeChange={vi.fn()}
      opponentVoice
      store={{ addAttempt, updateAttempt: vi.fn(), listAttempts: () => Promise.resolve([]) }}
      client={{ transcribe: vi.fn(), joute: () => new Promise<never>(() => undefined) }}
      random={() => 0}
      now={now}
      {...props}
    />,
  );
  await advance(0);
  await click("Lancer la joute");
}

const chrono = () => screen.queryByRole("timer");

beforeEach(() => {
  spoken = [];
  addAttempt.mockClear();
  vi.useFakeTimers({ now: 0 });
  vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [],
    cancel: () => undefined,
    speak: (u: Utterance) => spoken.push(u),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("start of a turn's chrono (ADR 0014)", () => {
  test("voice on: once the line has been read aloud, with no button to press", async () => {
    await start();
    await advance(5000);
    expect(screen.getByText(line)).toBeInTheDocument();
    expect(chrono()).not.toBeInTheDocument();
    await act(async () => {
      spoken[0]?.onend?.();
      await Promise.resolve();
    });
    expect(chrono()).toBeInTheDocument();
  });

  test("voice off: after the reading delay, with the line on screen", async () => {
    await start({ opponentVoice: false });
    expect(screen.getByText(line)).toBeInTheDocument();
    expect(screen.getByText("Lis la réplique : le chrono va partir.")).toBeInTheDocument();
    await advance(5999);
    expect(chrono()).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await advance(1);
    expect(chrono()).toBeInTheDocument();
    expect(spoken).toHaveLength(0);
  });

  test("reading skipped: after the reading delay", async () => {
    await start();
    await click("Passer la lecture");
    await advance(5999);
    expect(chrono()).not.toBeInTheDocument();
    await advance(1);
    expect(chrono()).toBeInTheDocument();
  });

  test("voice unavailable: after the reading delay", async () => {
    vi.stubGlobal("speechSynthesis", undefined);
    await start();
    // The missing voice is reported on the next tick; the delay runs from there.
    await advance(1);
    await advance(5999);
    expect(chrono()).not.toBeInTheDocument();
    await advance(1);
    expect(chrono()).toBeInTheDocument();
  });

  test("Rapidité is measured from the chrono start, not from the line", async () => {
    await start({ opponentVoice: false });
    await advance(6000);
    await advance(1500);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Non" } });
    await click("Valider");
    expect(addAttempt.mock.calls[0]?.[0].metrics.latencyMs).toBe(1500);
  });
});

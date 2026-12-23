import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { speak } from "./speech.ts";

class Utterance {
  lang = "";
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  text: string;
  constructor(text: string) {
    this.text = text;
  }
}

let spoken: Utterance[] = [];

beforeEach(() => {
  spoken = [];
  vi.useFakeTimers();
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

// The joute waits for a reading delay when nothing was read aloud (ADR 0014).
describe("speak, what it reports", () => {
  test("says the line was read when the reading ends", () => {
    const done = vi.fn();
    speak("Et alors ?", done);
    spoken[0]?.onend?.();
    expect(done).toHaveBeenCalledExactlyOnceWith(true);
  });

  test("says it was not read when the voice fails", () => {
    const done = vi.fn();
    speak("Et alors ?", done);
    spoken[0]?.onerror?.();
    expect(done).toHaveBeenCalledExactlyOnceWith(false);
  });

  test("says it was not read without speech synthesis", () => {
    vi.stubGlobal("speechSynthesis", undefined);
    const done = vi.fn();
    speak("Et alors ?", done);
    vi.runAllTimers();
    expect(done).toHaveBeenCalledExactlyOnceWith(false);
  });

  test("says it was not read when the end is never reported", () => {
    const done = vi.fn();
    speak("Et alors ?", done);
    vi.runAllTimers();
    expect(done).toHaveBeenCalledExactlyOnceWith(false);
  });
});

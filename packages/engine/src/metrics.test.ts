import type { Transcript } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { measureTextAnswer, measureVoiceAnswer } from "./metrics.ts";

function transcript(words: [string, number, number][]): Transcript {
  return {
    text: words.map(([word]) => word).join(" "),
    words: words.map(([word, startMs, endMs]) => ({ word, startMs, endMs })),
    durationMs: null,
    language: "fr",
  };
}

describe("measureVoiceAnswer", () => {
  test("latency runs from the situation being shown to the first timestamped word", () => {
    // Recording started 300 ms before the situation was fully shown; first word at 2.1 s.
    const metrics = measureVoiceAnswer({
      transcript: transcript([
        ["Je", 2100, 2300],
        ["comprends", 2300, 2900],
      ]),
      situationShownAfterMs: 300,
    });
    expect(metrics.latencyMs).toBe(1800);
  });

  test("words per minute counts words over the span from the first word to the last", () => {
    // 5 words between 1.0 s and 3.0 s: 2 s of speech, so 150 words per minute.
    const metrics = measureVoiceAnswer({
      transcript: transcript([
        ["Pas", 1000, 1200],
        ["tout", 1200, 1500],
        ["à", 1500, 1600],
        ["fait", 1600, 2000],
        ["exact", 2500, 3000],
      ]),
      situationShownAfterMs: 0,
    });
    expect(metrics.wordsPerMinute).toBe(150);
  });

  test("an answer with no recognised word has no latency and no rate", () => {
    const metrics = measureVoiceAnswer({ transcript: transcript([]), situationShownAfterMs: 200 });
    expect(metrics).toEqual({ latencyMs: null, wordsPerMinute: null });
  });

  test("a single word with no measurable duration has a latency but no rate", () => {
    const metrics = measureVoiceAnswer({
      transcript: transcript([["Non", 1500, 1500]]),
      situationShownAfterMs: 500,
    });
    expect(metrics).toEqual({ latencyMs: 1000, wordsPerMinute: null });
  });

  test("a word timestamped before the situation was shown counts as an immediate answer", () => {
    // Whisper timestamps can land a little early.
    const metrics = measureVoiceAnswer({
      transcript: transcript([["Oui", 100, 400]]),
      situationShownAfterMs: 250,
    });
    expect(metrics.latencyMs).toBe(0);
  });

  test("latency is a whole number of milliseconds", () => {
    const metrics = measureVoiceAnswer({
      transcript: transcript([["Oui", 1000, 1400]]),
      situationShownAfterMs: 212.6,
    });
    expect(metrics.latencyMs).toBe(787);
  });
});

describe("measureTextAnswer", () => {
  test("latency runs from the situation being shown to the first keystroke; no rate", () => {
    expect(measureTextAnswer({ situationShownAt: 10_000, firstKeystrokeAt: 12_345.6 })).toEqual({
      latencyMs: 2346,
      wordsPerMinute: null,
    });
  });

  test("an answer never typed has no latency", () => {
    expect(measureTextAnswer({ situationShownAt: 10_000, firstKeystrokeAt: null })).toEqual({
      latencyMs: null,
      wordsPerMinute: null,
    });
  });
});

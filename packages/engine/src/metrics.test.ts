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
  test("latency runs from the situation being shown to the detected start of speech", () => {
    // Whisper puts the first word at 0 ms even after a silence; only the onset tells when speech began.
    const metrics = measureVoiceAnswer({
      transcript: transcript([
        ["Je", 0, 2300],
        ["comprends", 2300, 2900],
      ]),
      speechOnsetMs: 2100,
      situationShownAfterMs: 300,
    });
    expect(metrics.latencyMs).toBe(1800);
  });

  test("words per minute counts words from the start of speech to the end of the last word", () => {
    // 5 words between the onset at 1.0 s and the end at 3.0 s: 150 words per minute.
    const metrics = measureVoiceAnswer({
      transcript: transcript([
        ["Pas", 0, 1200],
        ["tout", 1200, 1500],
        ["à", 1500, 1600],
        ["fait", 1600, 2000],
        ["exact", 2500, 3000],
      ]),
      speechOnsetMs: 1000,
      situationShownAfterMs: 0,
    });
    expect(metrics.wordsPerMinute).toBe(150);
  });

  test("words with no detected onset give no latency and no rate rather than a guess", () => {
    const metrics = measureVoiceAnswer({
      transcript: transcript([["Non", 0, 1500]]),
      speechOnsetMs: null,
      situationShownAfterMs: 200,
    });
    expect(metrics).toEqual({ latencyMs: null, wordsPerMinute: null });
  });

  test("an answer with no recognised word has no latency and no rate, even with an onset", () => {
    // A cough or a noise can trip the detector without being an answer.
    const metrics = measureVoiceAnswer({
      transcript: transcript([]),
      speechOnsetMs: 900,
      situationShownAfterMs: 200,
    });
    expect(metrics).toEqual({ latencyMs: null, wordsPerMinute: null });
  });

  test("an onset before the situation was shown is not a latency", () => {
    const metrics = measureVoiceAnswer({
      transcript: transcript([["Oui", 0, 900]]),
      speechOnsetMs: 250,
      situationShownAfterMs: 400,
    });
    expect(metrics.latencyMs).toBeNull();
  });

  test("a last word ending at or before the onset gives no rate", () => {
    const metrics = measureVoiceAnswer({
      transcript: transcript([["Oui", 0, 800]]),
      speechOnsetMs: 800,
      situationShownAfterMs: 0,
    });
    expect(metrics).toEqual({ latencyMs: 800, wordsPerMinute: null });
  });

  test("latency is a whole number of milliseconds", () => {
    const metrics = measureVoiceAnswer({
      transcript: transcript([["Oui", 0, 1400]]),
      speechOnsetMs: 1000,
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

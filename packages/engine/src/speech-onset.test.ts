import { describe, expect, test } from "vitest";

import { createSpeechOnsetDetector, rmsLevel } from "./speech-onset.ts";

const FRAME_MS = 20;

/** Feeds one level per frame (every 20 ms from 0) and returns the first onset reported. */
function onsetOf(levels: number[]): number | null {
  const detector = createSpeechOnsetDetector();
  for (const [i, level] of levels.entries()) {
    const onset = detector.push(i * FRAME_MS, level);
    if (onset !== null) return onset;
  }
  return null;
}

/** `ms` of a constant level, as 20 ms frames. */
function span(ms: number, level: number): number[] {
  return Array.from({ length: ms / FRAME_MS }, () => level);
}

describe("createSpeechOnsetDetector", () => {
  test("reports the start of a sustained signal after silence", () => {
    expect(onsetOf([...span(1000, 0.002), ...span(500, 0.2)])).toBe(1000);
  });

  test("ignores a click shorter than the hold time", () => {
    const levels = [...span(600, 0.002), ...span(60, 0.5), ...span(400, 0.002), ...span(400, 0.2)];
    expect(onsetOf(levels)).toBe(1060);
  });

  test("measures the background noise over the first 200 ms, whatever the frame rate", () => {
    const detector = createSpeechOnsetDetector();
    const frames: [number, number][] = [
      [0, 0.002],
      [50, 0.002],
      [100, 0.002],
      [150, 0.002],
      [200, 0.002],
      [250, 0.2],
      [300, 0.2],
      [350, 0.2],
      [400, 0.2],
    ];
    const onsets = frames.map(([time, level]) => detector.push(time, level));
    expect(onsets.at(-1)).toBe(250);
  });

  test("near-total silence does not lower the threshold to nothing", () => {
    // Noise suppression can bring the background to zero; a faint hiss is still not speech.
    expect(onsetOf([...span(400, 0), ...span(400, 0.003)])).toBeNull();
    expect(onsetOf([...span(400, 0), ...span(400, 0.003), ...span(400, 0.1)])).toBe(800);
  });

  test("speech that rises above the noise of a loud room is still found", () => {
    expect(onsetOf([...span(400, 0.05), ...span(400, 0.06), ...span(400, 0.3)])).toBe(800);
  });

  test("never reports an onset inside the noise measurement window", () => {
    expect(onsetOf(span(1000, 0.2))).toBeNull();
  });
});

describe("rmsLevel", () => {
  test("is the root mean square of the samples", () => {
    expect(rmsLevel(Float32Array.from([0.5, -0.5, 0.5, -0.5]))).toBe(0.5);
    expect(rmsLevel(Float32Array.from([0.3, 0, -0.4, 0]))).toBeCloseTo(0.25);
  });

  test("is zero for an empty buffer", () => {
    expect(rmsLevel(new Float32Array(0))).toBe(0);
  });
});

test("finds the onset in synthetic audio: 700 ms of faint noise, then a 220 Hz voice-level tone", () => {
  const sampleRate = 16_000;
  const frameSamples = (sampleRate * FRAME_MS) / 1000;
  let seed = 1;
  // Deterministic pseudo-random noise around ±0.002.
  const noise = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return (seed / 2_147_483_647 - 0.5) * 0.004;
  };
  const sample = (i: number) =>
    i < 0.7 * sampleRate ? noise() : 0.2 * Math.sin((2 * Math.PI * 220 * i) / sampleRate) + noise();

  const detector = createSpeechOnsetDetector();
  let onset: number | null = null;
  for (let frame = 0; frame * FRAME_MS < 1500 && onset === null; frame += 1) {
    const samples = Float32Array.from({ length: frameSamples }, (_, k) =>
      sample(frame * frameSamples + k),
    );
    onset = detector.push(frame * FRAME_MS, rmsLevel(samples));
  }
  expect(onset).toBe(700);
});

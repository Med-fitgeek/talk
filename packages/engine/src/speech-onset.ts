// F-13: Whisper stretches the first word over the leading silence (specs/docs/research/voix-2026-12.md),
// so the start of speech is detected from the microphone level while recording.

export interface SpeechOnsetDetector {
  /**
   * Feeds the level (RMS, 0 to 1) measured at `timeMs` from the start of the recording, in
   * increasing time order. Returns the onset time once speech is confirmed, otherwise null.
   */
  push(timeMs: number, level: number): number | null;
}

/** Background noise is measured over the start of the recording, before anyone can answer. */
const CALIBRATION_MS = 200;
/** Speech is louder than this many times the background noise... */
const NOISE_FACTOR = 3;
/** ...and than this absolute level, so that a silent background does not make a hiss count. */
const MIN_LEVEL = 0.01;
/** The signal must stay above the threshold this long to count as speech, not a click. */
const HOLD_MS = 150;

export function createSpeechOnsetDetector(): SpeechOnsetDetector {
  const noise: number[] = [];
  let candidate: number | null = null;
  let onset: number | null = null;
  return {
    push(timeMs, level) {
      if (onset !== null) return onset;
      if (timeMs < CALIBRATION_MS || noise.length === 0) {
        noise.push(level);
        return null;
      }
      const floor = noise.reduce((a, b) => a + b, 0) / noise.length;
      if (level <= Math.max(floor * NOISE_FACTOR, MIN_LEVEL)) {
        candidate = null;
        return null;
      }
      candidate ??= timeMs;
      if (timeMs - candidate >= HOLD_MS) onset = candidate;
      return onset;
    },
  };
}

/** Level of a buffer of audio samples (-1 to 1): their root mean square. */
export function rmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.sqrt(sum / samples.length);
}

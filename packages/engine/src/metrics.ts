import type { Transcript } from "@talk/shared";

export interface AnswerMetrics {
  latencyMs: number | null;
  wordsPerMinute: number | null;
}

export interface VoiceAnswer {
  /** Whisper's word timestamps; only the end of the last word is used (see below). */
  transcript: Transcript;
  /** Detected start of speech, from the start of the recording; null when none was detected. */
  speechOnsetMs: number | null;
  /** Time between the start of the recording and the situation being fully shown. */
  situationShownAfterMs: number;
}

/**
 * F-13 for an oral answer. Whisper stretches the first word over the leading silence
 * (specs/docs/research/voix-2026-12.md), so the start of speech comes from the onset detected in
 * the browser, never from the first word. Without an onset, nothing is measured rather than guessed.
 */
export function measureVoiceAnswer({
  transcript,
  speechOnsetMs,
  situationShownAfterMs,
}: VoiceAnswer): AnswerMetrics {
  const { words } = transcript;
  const last = words.at(-1);
  if (!last || speechOnsetMs === null) return { latencyMs: null, wordsPerMinute: null };
  const latency = Math.round(speechOnsetMs - situationShownAfterMs);
  const speakingMs = last.endMs - speechOnsetMs;
  return {
    latencyMs: latency >= 0 ? latency : null,
    wordsPerMinute: speakingMs > 0 ? (words.length * 60_000) / speakingMs : null,
  };
}

export interface TextAnswer {
  /** Clock readings (ms) from the same clock. */
  situationShownAt: number;
  /** null when nothing was typed. */
  firstKeystrokeAt: number | null;
}

/** F-13: in writing, latency runs to the first keystroke; there is no speaking rate. */
export function measureTextAnswer({
  situationShownAt,
  firstKeystrokeAt,
}: TextAnswer): AnswerMetrics {
  return {
    latencyMs: firstKeystrokeAt === null ? null : Math.round(firstKeystrokeAt - situationShownAt),
    wordsPerMinute: null,
  };
}

import type { Transcript } from "@talk/shared";

export interface AnswerMetrics {
  latencyMs: number | null;
  wordsPerMinute: number | null;
}

export interface VoiceAnswer {
  transcript: Transcript;
  /** Time between the start of the recording and the situation being fully shown. */
  situationShownAfterMs: number;
}

export function measureVoiceAnswer({
  transcript,
  situationShownAfterMs,
}: VoiceAnswer): AnswerMetrics {
  const { words } = transcript;
  const first = words[0];
  const last = words.at(-1);
  if (!first || !last) return { latencyMs: null, wordsPerMinute: null };
  const speakingMs = last.endMs - first.startMs;
  return {
    // Whisper timestamps can land a little before the situation was shown.
    latencyMs: Math.max(0, Math.round(first.startMs - situationShownAfterMs)),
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

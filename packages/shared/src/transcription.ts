import { z } from "zod";

// F-12. Times are integer milliseconds from the start of the recording.
export const TranscriptWord = z.object({
  word: z.string(),
  startMs: z.number().int().nonnegative(),
  endMs: z.number().int().nonnegative(),
});
export type TranscriptWord = z.infer<typeof TranscriptWord>;

export const Transcript = z.object({
  text: z.string(),
  words: z.array(TranscriptWord),
  durationMs: z.number().int().nonnegative().nullable(),
  language: z.string().nullable(),
});
export type Transcript = z.infer<typeof Transcript>;

export const TRANSCRIBE_LANGUAGES = ["fr"] as const;
export const TranscribeLanguage = z.enum(TRANSCRIBE_LANGUAGES);
export type TranscribeLanguage = z.infer<typeof TranscribeLanguage>;

// Recordings longer than this are rejected before transcription.
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

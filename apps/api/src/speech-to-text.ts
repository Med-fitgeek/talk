import { Transcript, type TranscribeLanguage, type TranscriptWord } from "@talk/shared";

// Replaceable provider (architecture: "Interfaces remplaçables").
export interface SpeechToText {
  transcribe(audio: ArrayBuffer, options: { language: TranscribeLanguage }): Promise<Transcript>;
}

const WHISPER_MODEL = "@cf/openai/whisper-large-v3-turbo";

export function workersAiSpeechToText(ai: Ai): SpeechToText {
  return {
    async transcribe(audio, { language }) {
      // No VAD filter: silences must stay in the timeline to measure the delay before the first word.
      const output = await ai.run(WHISPER_MODEL, { audio: toBase64(audio), language });
      const words = mergeElisions(
        (output.segments ?? []).flatMap((segment) =>
          (segment.words ?? []).flatMap((w) => {
            const word = w.word?.trim();
            if (!word || w.start === undefined || w.end === undefined) return [];
            return [{ word, startMs: toMs(w.start), endMs: toMs(w.end) }];
          }),
        ),
      );
      const info = output.transcription_info;
      return Transcript.parse({
        text: output.text.trim(),
        words,
        durationMs: info?.duration === undefined ? null : toMs(info.duration),
        language: info?.language ?? null,
      });
    },
  };
}

// Whisper splits French elisions ("d" + "'accord"); glue a token starting with an apostrophe
// back onto the previous word.
export function mergeElisions(words: TranscriptWord[]): TranscriptWord[] {
  const merged: TranscriptWord[] = [];
  for (const word of words) {
    const previous = merged.at(-1);
    if (previous && /^['’]/.test(word.word)) {
      merged[merged.length - 1] = {
        word: previous.word + word.word,
        startMs: previous.startMs,
        endMs: word.endMs,
      };
    } else {
      merged.push(word);
    }
  }
  return merged;
}

function toMs(seconds: number): number {
  return Math.max(0, Math.round(seconds * 1000));
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

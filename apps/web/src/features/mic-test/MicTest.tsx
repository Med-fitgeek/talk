import type { Transcript } from "@talk/shared";
import { useState, useSyncExternalStore } from "react";

import { type ApiClient, ApiError, api } from "../../api/client.ts";
import { useRecorder } from "../../audio/useRecorder.ts";
import { messages } from "../../i18n/index.ts";

const MAX_RECORDING_MS = 30_000;
const t = messages.micTest;

type Phase =
  | { kind: "ready" }
  | { kind: "transcribing" }
  | { kind: "done"; transcript: Transcript }
  | { kind: "failed"; message: string };

export function MicTest({ client = api }: { client?: Pick<ApiClient, "transcribe"> }) {
  const [phase, setPhase] = useState<Phase>({ kind: "ready" });
  const [text, setText] = useState("");
  const online = useOnline();

  const recorder = useRecorder({
    maxDurationMs: MAX_RECORDING_MS,
    onRecorded: (audio) => {
      setPhase({ kind: "transcribing" });
      client.transcribe(audio).then(
        (transcript) => {
          setText(transcript.text);
          setPhase({ kind: "done", transcript });
        },
        (error: unknown) => {
          setPhase({ kind: "failed", message: failureMessage(error) });
        },
      );
    },
  });

  const recording = recorder.state.status === "recording";
  const busy = phase.kind === "transcribing";

  return (
    <section className="card" aria-labelledby="mic-test-title">
      <h2 id="mic-test-title">{t.title}</h2>
      <p>{t.intro}</p>
      <p className="notice">{t.privacy}</p>

      {recorder.state.status === "unsupported" ? (
        <p role="alert">{t.unsupported}</p>
      ) : (
        <button
          type="button"
          className={recording ? "button button-stop" : "button"}
          disabled={busy || (!online && !recording)}
          onClick={() => {
            if (recording) recorder.stop();
            else void recorder.start();
          }}
        >
          {recording ? t.stop : t.start}
        </button>
      )}

      <p role="status" className="status">
        {!online ? t.needsNetwork : recording ? t.recording : busy ? t.transcribing : ""}
      </p>
      {recorder.state.status === "denied" && <p role="alert">{t.micDenied}</p>}
      {phase.kind === "failed" && <p role="alert">{phase.message}</p>}

      {phase.kind === "done" && (
        <>
          <label className="field">
            <span>{t.transcriptLabel}</span>
            <textarea
              value={text}
              rows={3}
              onChange={(event) => {
                setText(event.target.value);
              }}
            />
          </label>
          <h3>{t.wordsTitle}</h3>
          <ol className="words">
            {phase.transcript.words.map((word, index) => (
              <li key={`${String(index)}-${word.word}`}>
                <span className="word-time">{t.seconds(word.startMs)}</span> {word.word}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

function failureMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === "daily_audio_quota_exceeded" && error.resetsOn) {
    return t.audioQuota(error.resetsOn);
  }
  return t.failed;
}

function useOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("online", onChange);
      window.addEventListener("offline", onChange);
      return () => {
        window.removeEventListener("online", onChange);
        window.removeEventListener("offline", onChange);
      };
    },
    () => navigator.onLine,
  );
}

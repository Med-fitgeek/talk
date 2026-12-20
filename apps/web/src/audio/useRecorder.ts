import { useCallback, useEffect, useRef, useState } from "react";

// WebM/Opus first: Chrome also offers audio/mp4, but Whisper on Workers AI returned a
// hallucinated transcript for Chrome's MP4 output. Safari (iOS) falls back to MP4/AAC.
const PREFERRED_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
];

export function pickMimeType(isSupported: (type: string) => boolean): string | undefined {
  return PREFERRED_TYPES.find((type) => isSupported(type));
}

export type RecorderState =
  | { status: "idle" }
  | { status: "recording"; startedAt: number }
  | { status: "denied" }
  | { status: "unsupported" };

export interface UseRecorderOptions {
  /** F-11: recording stops by itself after this duration. */
  maxDurationMs: number;
  onRecorded: (audio: Blob) => void;
}

export function useRecorder({ maxDurationMs, onRecorded }: UseRecorderOptions) {
  const [state, setState] = useState<RecorderState>(() =>
    typeof MediaRecorder === "undefined" ? { status: "unsupported" } : { status: "idle" },
  );
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onRecordedRef = useRef(onRecorded);
  useEffect(() => {
    onRecordedRef.current = onRecorded;
  }, [onRecorded]);

  const stop = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  /** Resolves to true once recording has started, false if the microphone was refused. */
  const start = useCallback(async (): Promise<boolean> => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState({ status: "denied" });
      return false;
    }
    const mimeType = pickMimeType((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.addEventListener("dataavailable", (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    });
    recorder.addEventListener("stop", () => {
      for (const track of stream.getTracks()) track.stop();
      recorderRef.current = null;
      setState({ status: "idle" });
      // Some browsers leave mimeType empty when none was requested.
      const type = recorder.mimeType !== "" ? recorder.mimeType : (mimeType ?? "");
      onRecordedRef.current(new Blob(chunks, { type }));
    });
    recorderRef.current = recorder;
    recorder.start();
    setState({ status: "recording", startedAt: performance.now() });
    timerRef.current = setTimeout(stop, maxDurationMs);
    return true;
  }, [maxDurationMs, stop]);

  useEffect(() => stop, [stop]);

  return { state, start, stop };
}

import { createSpeechOnsetDetector } from "@talk/engine";
import { useCallback, useEffect, useRef, useState } from "react";

import { openLevelMeter } from "./levelMeter.ts";

/** How often the microphone level is read to detect the start of speech. */
const LEVEL_SAMPLE_MS = 20;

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

export interface Recording {
  audio: Blob;
  /**
   * Start of speech from the start of the recording, detected from the microphone level (F-13);
   * null when none was detected or Web Audio is unavailable.
   */
  speechOnsetMs: number | null;
  durationMs: number;
}

export interface UseRecorderOptions {
  /** F-11: recording stops by itself after this duration. */
  maxDurationMs: number;
  onRecorded: (recording: Recording) => void;
  /** Monotonic clock in ms; injected by tests. */
  now?: () => number;
}

export function useRecorder({
  maxDurationMs,
  onRecorded,
  now = () => performance.now(),
}: UseRecorderOptions) {
  const [state, setState] = useState<RecorderState>(() =>
    typeof MediaRecorder === "undefined" ? { status: "unsupported" } : { status: "idle" },
  );
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nowRef = useRef(now);
  useEffect(() => {
    nowRef.current = now;
  }, [now]);
  const onRecordedRef = useRef(onRecorded);
  useEffect(() => {
    onRecordedRef.current = onRecorded;
  }, [onRecorded]);

  const levelListeners = useRef(new Set<(level: number) => void>());
  /** The microphone level while recording, for the sound wave; nothing is kept. */
  const subscribeLevel = useCallback((listener: (level: number) => void) => {
    levelListeners.current.add(listener);
    return () => {
      levelListeners.current.delete(listener);
    };
  }, []);

  /** Set once the component that records is gone: what it recorded is dropped. */
  const abandoned = useRef(false);

  const stop = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  /**
   * Resolves to the clock reading at which recording started (the origin of `speechOnsetMs`),
   * or null if the microphone was refused.
   */
  const start = useCallback(async (): Promise<number | null> => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState({ status: "denied" });
      return null;
    }
    if (abandoned.current) {
      for (const track of stream.getTracks()) track.stop();
      return null;
    }
    const mimeType = pickMimeType((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    const meter = openLevelMeter(stream);
    const detector = createSpeechOnsetDetector();
    let speechOnsetMs: number | null = null;
    let sampler: ReturnType<typeof setInterval> | null = null;
    let startedAt = 0;
    const stopSampling = () => {
      if (sampler) clearInterval(sampler);
      sampler = null;
    };
    recorder.addEventListener("dataavailable", (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    });
    recorder.addEventListener("stop", () => {
      const stoppedAt = nowRef.current();
      stopSampling();
      meter?.close();
      for (const track of stream.getTracks()) track.stop();
      recorderRef.current = null;
      setState({ status: "idle" });
      if (abandoned.current) return;
      // Some browsers leave mimeType empty when none was requested.
      const type = recorder.mimeType !== "" ? recorder.mimeType : (mimeType ?? "");
      const durationMs = Math.max(0, Math.round(stoppedAt - startedAt));
      onRecordedRef.current({ audio: new Blob(chunks, { type }), speechOnsetMs, durationMs });
    });
    recorderRef.current = recorder;
    recorder.start();
    startedAt = nowRef.current();
    if (meter) {
      sampler = setInterval(() => {
        const level = meter.read();
        speechOnsetMs ??= detector.push(nowRef.current() - startedAt, level);
        for (const listener of levelListeners.current) listener(level);
      }, LEVEL_SAMPLE_MS);
    }
    setState({ status: "recording", startedAt });
    timerRef.current = setTimeout(stop, maxDurationMs);
    return startedAt;
  }, [maxDurationMs, stop]);

  useEffect(() => {
    abandoned.current = false;
    return () => {
      abandoned.current = true;
      stop();
    };
  }, [stop]);

  return { state, start, stop, subscribeLevel };
}

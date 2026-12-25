// Hearing one's own answer again (ADR 0020). The recording lives in memory while this is on
// screen: never stored, never exported, and its address is revoked on the way out.
import { useEffect, useRef, useState } from "react";

import { messages } from "../../i18n/index.ts";
import { Icon } from "./Icon.tsx";

const t = messages.replay;
const BARS = 32;

export interface SpokenRecording {
  audio: Blob;
  /** Browsers often cannot tell the length of what they recorded. */
  durationMs: number;
}

export function Replay({ recording }: { recording: SpokenRecording }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(0);

  useEffect(() => {
    const element = audio.current;
    if (!element || typeof URL.createObjectURL !== "function") return;
    const url = URL.createObjectURL(recording.audio);
    element.src = url;
    return () => {
      element.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [recording]);

  function toggle() {
    const element = audio.current;
    if (!element) return;
    if (playing) element.pause();
    else
      void element.play().catch((error: unknown) => {
        console.error("Could not play the recording", error);
      });
  }

  const seconds = Math.max(1, Math.round(recording.durationMs / 1000));
  return (
    <div className="replay">
      <div className="replay-player">
        <button
          type="button"
          className="replay-button"
          aria-label={playing ? t.pause : t.play}
          onClick={toggle}
        >
          <Icon name={playing ? "pause" : "play"} />
        </button>
        <span className="replay-wave" aria-hidden="true">
          {Array.from({ length: BARS }, (_, i) => (
            <i key={i} data-on={i < done * BARS} />
          ))}
        </span>
        <span className="replay-time">{t.seconds(seconds)}</span>
      </div>
      <p className="hint">{t.kept}</p>
      <audio
        ref={audio}
        onPlay={() => {
          setPlaying(true);
        }}
        onPause={() => {
          setPlaying(false);
        }}
        onEnded={() => {
          setPlaying(false);
          setDone(0);
        }}
        onTimeUpdate={(event) => {
          const element = event.currentTarget;
          const length = Number.isFinite(element.duration)
            ? element.duration
            : recording.durationMs / 1000;
          setDone(length > 0 ? element.currentTime / length : 0);
        }}
      />
    </div>
  );
}

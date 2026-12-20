import { rmsLevel } from "@talk/engine";

export interface LevelMeter {
  /** Current level of the microphone (RMS of the latest ~20 ms, 0 to 1). */
  read(): number;
  close(): void;
}

/** Web Audio analyser on the microphone stream; null where Web Audio is missing or fails. */
export function openLevelMeter(stream: MediaStream): LevelMeter | null {
  if (typeof AudioContext === "undefined") return null;
  try {
    const context = new AudioContext();
    // iOS can create the context suspended when it starts after an await.
    void context.resume();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    // About 21 ms at 48 kHz, read every 20 ms.
    analyser.fftSize = 1024;
    source.connect(analyser);
    const buffer = new Float32Array(analyser.fftSize);
    return {
      read() {
        analyser.getFloatTimeDomainData(buffer);
        return rmsLevel(buffer);
      },
      close() {
        source.disconnect();
        void context.close();
      },
    };
  } catch {
    return null;
  }
}

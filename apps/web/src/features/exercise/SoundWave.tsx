// The microphone level while recording (ADR 0020). Drawn straight on the elements: twenty updates
// a second must not render React again.
import { useEffect, useRef } from "react";

const BARS = 24;
/** Speech sits well under full scale: stretch it so the wave moves. */
const GAIN = 8;
/** One bar in this many samples of 20 ms. */
const EVERY = 4;

export function SoundWave({
  subscribe,
}: {
  subscribe: (listener: (level: number) => void) => () => void;
}) {
  const wave = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let count = 0;
    return subscribe((level) => {
      count += 1;
      if (count % EVERY !== 0) return;
      const bars = wave.current?.children;
      if (!bars) return;
      for (let i = 0; i < bars.length - 1; i += 1) {
        const next = (bars[i + 1] as HTMLElement).style.getPropertyValue("--level");
        (bars[i] as HTMLElement).style.setProperty("--level", next);
      }
      const last = bars[bars.length - 1] as HTMLElement | undefined;
      last?.style.setProperty("--level", Math.min(1, level * GAIN).toFixed(2));
    });
  }, [subscribe]);
  return (
    <span ref={wave} className="wave" aria-hidden="true">
      {Array.from({ length: BARS }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

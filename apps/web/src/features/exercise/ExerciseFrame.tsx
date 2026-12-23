// An exercise takes the whole screen: the tab bar hides while one is mounted (styles.css), and
// the cross is the way out (design.md section 2).
import type { ReactNode } from "react";

import { Icon } from "./Icon.tsx";

export function ExerciseFrame({
  quitLabel,
  onQuit,
  progress,
  children,
}: {
  /** Accessible name of the cross. */
  quitLabel: string;
  onQuit: () => void;
  /** Where the learner is in a series, such as the daily session's step. */
  progress?: { done: number; total: number; label?: string } | undefined;
  children: ReactNode;
}) {
  return (
    <div className="exercise">
      <div className="exercise-head">
        <button type="button" className="quit" aria-label={quitLabel} onClick={onQuit}>
          <Icon name="close" />
        </button>
        {progress && (
          <>
            {/* Past a dozen, the segments join into a bar. */}
            <span
              className={progress.total > 12 ? "segments segments-bar" : "segments"}
              aria-hidden="true"
            >
              {Array.from({ length: progress.total }, (_, i) => (
                <i key={i} data-done={i < progress.done} />
              ))}
            </span>
            {progress.label !== undefined && <p className="session-progress">{progress.label}</p>}
          </>
        )}
      </div>
      {children}
    </div>
  );
}

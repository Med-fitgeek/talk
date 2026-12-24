/** The chrono: a ring, or a bar where height is scarce; the number always shows. */
export function Chrono({
  variant,
  fraction,
  label,
  text,
  late,
}: {
  variant: "ring" | "bar";
  /** What is left of the time, from 1 down to 0. */
  fraction: number;
  label: string;
  text: string;
  /** The last five seconds. */
  late: boolean;
}) {
  const left = Math.min(1, Math.max(0, fraction));
  return (
    <div className={`chrono chrono-${variant}${late ? " chrono-late" : ""}`}>
      {variant === "ring" ? (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="chrono-track" cx="50" cy="50" r="44" />
          <circle
            className="chrono-left"
            cx="50"
            cy="50"
            r="44"
            pathLength="100"
            strokeDasharray={`${String(left * 100)} 100`}
          />
        </svg>
      ) : (
        <span className="chrono-track" aria-hidden="true">
          <span className="chrono-left" style={{ width: `${String(left * 100)}%` }} />
        </span>
      )}
      <p className="timer" role="timer" aria-label={label}>
        {text}
      </p>
    </div>
  );
}

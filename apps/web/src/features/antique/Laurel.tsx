// The laurel: a wreath open at the top, two branches of full leaves in metal (design.md
// section 3, ADR 0017). Beside the number of days in a row, and large at a session's closing.
import { type CSSProperties, useId } from "react";

// The gradient of --metal, along the wreath.
const STOPS = [
  [0, "from"],
  [0.24, "mid"],
  [0.44, "light"],
  [0.52, "light"],
  [0.7, "mid"],
  [1, "to"],
] as const;

const LEAF = "M1 0Q8 -5.5 15 0Q8 5.5 1 0Z";

/** A point of the circle the stems follow; the left branch mirrors the right one. */
function point(degrees: number, side: 1 | -1) {
  const radians = (degrees * Math.PI) / 180;
  const x = 50 + 36 * Math.cos(radians);
  return { x: side > 0 ? x : 100 - x, y: 48 + 36 * Math.sin(radians) };
}

function branch(side: 1 | -1) {
  const start = point(96, side);
  const end = point(245, side);
  const leaves = Array.from({ length: 6 }, (_, rank) => {
    const degrees = 115 + rank * 24;
    const { x, y } = point(degrees, side);
    const along = (degrees + 90) * side + (side < 0 ? 180 : 0);
    return [34, -34].map((spread) => ({
      rank,
      transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${String(along + spread)})`,
    }));
  }).flat();
  const stem = `M${start.x.toFixed(2)} ${start.y.toFixed(2)}A36 36 0 0 ${side > 0 ? "1" : "0"} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  return { stem, leaves };
}

const BRANCHES = [branch(1), branch(-1)];

export function Laurel({ className = "laurel" }: { className?: string }) {
  const id = `laurel${useId().replace(/\W/g, "")}`;
  const metal = `url(#${id})`;
  return (
    <svg className={className} viewBox="-6 -6 112 108" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="100" y2="40" gradientUnits="userSpaceOnUse">
          {STOPS.map(([offset, name]) => (
            <stop key={offset} offset={offset} style={{ stopColor: `var(--metal-${name})` }} />
          ))}
        </linearGradient>
      </defs>
      {BRANCHES.map(({ stem, leaves }) => (
        <g key={stem}>
          <path
            className="stem"
            d={stem}
            pathLength="1"
            fill="none"
            stroke={metal}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {leaves.map(({ rank, transform }) => (
            <g key={transform} transform={transform}>
              <path
                className="leaf"
                d={LEAF}
                fill={metal}
                style={{ "--leaf": rank } as CSSProperties}
              />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

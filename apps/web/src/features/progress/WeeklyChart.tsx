// One indicator by week, as an SVG line with its values also in text (F-55). A single series per
// chart: no colour carries a meaning.
import { type Series, weekOf } from "@talk/engine";

import { messages } from "../../i18n/index.ts";

const t = messages.progress;

const WIDTH = 320;
const HEIGHT = 110;
const LEFT = 8;
const RIGHT = WIDTH - 8;
const TOP = 22;
const BOTTOM = HEIGHT - 20;

/** "2026-12-21" as "21/12". */
export const shortDate = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

export function WeeklyChart({
  title,
  weeks,
  values,
  format,
  max,
  change,
}: {
  title: string;
  weeks: readonly string[];
  values: Series;
  format: (value: number) => string;
  /** The top of the scale when it is fixed; the largest value otherwise. */
  max?: number;
  /** A day (YYYY-MM-DD) the measure changed: marked on its week, and explained. */
  change?: { day: string; note: (day: string) => string };
}) {
  const points = values.flatMap((value, i) => (value === null ? [] : [{ value, i }]));
  const last = points.at(-1);
  const top = max ?? Math.max(1, ...points.map((p) => p.value));
  const x = (i: number) =>
    weeks.length === 1 ? WIDTH / 2 : LEFT + (i * (RIGHT - LEFT)) / (weeks.length - 1);
  const y = (value: number) => BOTTOM - (value / top) * (BOTTOM - TOP);
  // A week without a value breaks the line rather than inventing one.
  const path = points
    .map(
      (p, n) =>
        `${points[n - 1]?.i === p.i - 1 ? "L" : "M"}${String(x(p.i))} ${String(y(p.value))}`,
    )
    .join(" ");
  const latest = last && t.latest(format(last.value), shortDate(weeks[last.i] ?? ""));
  const changedAt = change ? weeks.indexOf(weekOf(new Date(`${change.day}T12:00:00Z`))) : -1;
  const note = change && changedAt >= 0 ? change.note(shortDate(change.day)) : null;
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      {!last ? (
        <p className="hint">{t.noData}</p>
      ) : (
        <>
          <p className="hint">{latest}</p>
          {note !== null && <p className="hint">{note}</p>}
          <svg
            viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
            role="img"
            aria-label={[title, latest, note].filter(Boolean).join(". ")}
          >
            <line className="chart-grid" x1={0} x2={WIDTH} y1={TOP} y2={TOP} />
            <line className="chart-axis" x1={0} x2={WIDTH} y1={BOTTOM} y2={BOTTOM} />
            <text x={0} y={TOP - 10}>
              {format(top)}
            </text>
            <text x={0} y={HEIGHT - 4}>
              {shortDate(weeks[0] ?? "")}
            </text>
            {weeks.length > 1 && (
              <text x={WIDTH} y={HEIGHT - 4} textAnchor="end">
                {shortDate(weeks.at(-1) ?? "")}
              </text>
            )}
            {note !== null && (
              <line
                className="chart-change"
                x1={x(changedAt)}
                x2={x(changedAt)}
                y1={TOP}
                y2={BOTTOM}
              />
            )}
            <path className="chart-line" d={path} />
            {points.map((p) => (
              <circle key={p.i} className="chart-point" cx={x(p.i)} cy={y(p.value)} r={4}>
                <title>{`${t.week(shortDate(weeks[p.i] ?? ""))} : ${format(p.value)}`}</title>
              </circle>
            ))}
          </svg>
          <details>
            <summary>{t.values}</summary>
            <table>
              <tbody>
                {weeks.map((week, i) => {
                  const value = values[i];
                  return (
                    <tr key={week}>
                      <th scope="row">{t.week(shortDate(week))}</th>
                      <td>{value === null || value === undefined ? t.noValue : format(value)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </details>
        </>
      )}
    </figure>
  );
}

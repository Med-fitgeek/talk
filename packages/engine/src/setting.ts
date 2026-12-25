// ADR 0019: everyday life comes first. A draw of situations or characters aims at 70 % of
// "quotidien" and 30 % of "travail", whatever the corpus holds of each.
import type { Setting } from "@talk/shared";

export const EVERYDAY_SHARE = 0.7;

/** The setting's side of the pool, drawn first; the whole pool when it holds one setting only. */
export function drawSetting<T extends { setting: Setting }>(
  pool: readonly T[],
  random: () => number,
): readonly T[] {
  const work = pool.filter((entry) => entry.setting === "travail");
  const everyday = pool.filter((entry) => entry.setting !== "travail");
  if (work.length === 0 || everyday.length === 0) return pool;
  return random() < EVERYDAY_SHARE ? everyday : work;
}

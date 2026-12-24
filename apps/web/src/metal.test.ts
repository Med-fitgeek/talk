// T9.1: text on the metal keeps the AA contrast on every stop, the lightest included.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, it } from "vitest";

// Read from disk: Vitest empties the CSS it imports.
const css = readFileSync(join(import.meta.dirname, "styles.css"), "utf8");

const [light = "", dark = ""] = css.split("@media (prefers-color-scheme: dark)");

function token(theme: string, name: string): string {
  const value = new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(theme)?.[1];
  if (!value) throw new Error(`Missing token ${name}`);
  return value;
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

it.each([
  ["light", light],
  ["dark", dark],
])("reads on the metal of the %s theme", (_, theme) => {
  for (const stop of ["from", "mid", "light", "to"]) {
    const ratio = contrast(token(theme, "on-accent"), token(theme, `metal-${stop}`));
    expect(ratio, stop).toBeGreaterThanOrEqual(4.5);
  }
});

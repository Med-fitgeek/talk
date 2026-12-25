// T13.1, ADR 0021: both themes keep the AA contrast, over the halos and on the glass.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// Read from disk: Vitest empties the CSS it imports.
const css = readFileSync(join(import.meta.dirname, "styles.css"), "utf8");

const [light = "", dark = ""] = css.split(':root[data-theme="dark"]');

type Rgb = [number, number, number];

const hex = (value: string): Rgb =>
  [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16)) as Rgb;

const mix = (over: Rgb, under: Rgb, share: number): Rgb =>
  over.map((channel, i) => channel * share + (under[i] ?? 0) * (1 - share)) as Rgb;

/** Every colour a halo can take, whatever the category. */
const halos = [...css.matchAll(/--c[1-4]: #([0-9a-f]{6});/g)].map(([, value = ""]) => hex(value));

function token(theme: string, name: string): Rgb {
  const value = new RegExp(`--${name}: #([0-9a-f]{6});`).exec(theme)?.[1];
  if (!value) throw new Error(`Missing token ${name}`);
  return hex(value);
}

/** The bar's colour over what is behind it, at its worst. */
function onGlass(theme: string, behind: Rgb): Rgb {
  const value = /--glass: rgb\((\d+) (\d+) (\d+) \/ (\d+)%\);/.exec(theme);
  if (!value) throw new Error("Missing token glass");
  const [r = 0, g = 0, b = 0, alpha = 0] = value.slice(1).map(Number);
  const mix = (over: number, under: number) => (over * alpha + under * (100 - alpha)) / 100;
  return [mix(r, behind[0]), mix(g, behind[1]), mix(b, behind[2])];
}

function luminance(colour: Rgb): number {
  const [r = 0, g = 0, b = 0] = colour.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

describe.each([
  ["light", light],
  ["dark", dark],
])("the %s theme", (_, theme) => {
  it.each([
    ["ink", "bg"],
    ["muted", "bg"],
    ["muted", "soft"],
    ["muted", "card"],
    ["accent", "bg"],
    ["accent", "soft"],
    ["bg", "ink"],
    ["on-accent", "accent"],
    ["off-ink", "off"],
    ["late", "bg"],
    ["danger", "bg"],
    ["good", "bg"],
  ])("reads %s on %s", (text, ground) => {
    expect(contrast(token(theme, text), token(theme, ground))).toBeGreaterThanOrEqual(4.5);
  });

  // ADR 0021: measured where a halo is strongest, on the page and on a glass surface over it.
  const grounds = () => {
    const bg = token(theme, "bg");
    const opacity = Number(/--halo-opacity: ([\d.]+);/.exec(theme)?.[1]);
    const surface = /--surface: rgb\((\d+) (\d+) (\d+) \/ (\d+)%\);/.exec(theme);
    if (!surface || !(opacity > 0)) throw new Error("Missing glass tokens");
    const [r = 0, g = 0, b = 0, alpha = 0] = surface.slice(1).map(Number);
    return [bg, ...halos.map((halo) => mix(halo, bg, opacity))].flatMap((ground) => [
      ground,
      mix([r, g, b], ground, alpha / 100),
    ]);
  };
  const worst = (text: Rgb, under = (ground: Rgb) => ground) =>
    Math.min(...grounds().map((ground) => contrast(text, under(ground))));

  it.each(["ink", "muted", "late", "danger", "good"])("reads %s over any halo", (text) => {
    expect(worst(token(theme, text))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["family", "friends", "couple", "neighbours", "shop", "work"])(
    "reads the hue of %s on its tint",
    (name) => {
      const hue = token(theme, `hue-${name}`);
      const tint = (ground: Rgb) => mix(hue, ground, 0.12);
      expect(worst(hue, tint)).toBeGreaterThanOrEqual(4.5);
      expect(worst(token(theme, "ink"), tint)).toBeGreaterThanOrEqual(4.5);
    },
  );

  // ADR 0021: in light, each rubric wears its colour, deeper when chosen.
  it.each([...css.matchAll(/--rubric: #([0-9a-f]{6});/g)].map(([, value = ""]) => value))(
    "reads the ink on the rubric %s",
    (value) => {
      const ink = token(theme, "ink");
      if (theme !== light) return;
      for (const share of [0.26, 0.58]) {
        expect(contrast(ink, mix(hex(value), [255, 255, 255], share))).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  // The blur evens out what is behind; black and white are the extremes it can reach.
  it.each(["ink", "muted"])("reads %s on a floating bar, whatever is behind", (text) => {
    for (const behind of [
      [0, 0, 0],
      [255, 255, 255],
    ] as Rgb[]) {
      expect(contrast(token(theme, text), onGlass(theme, behind))).toBeGreaterThanOrEqual(4.5);
    }
  });
});

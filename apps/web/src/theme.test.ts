// ADR 0020: the theme is set by a plain script in the head, before the first paint.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const script = readFileSync(join(import.meta.dirname, "../public/theme.js"), "utf8");
const page = readFileSync(join(import.meta.dirname, "../index.html"), "utf8");

let dark = false;
let deviceChanged: () => void = () => undefined;

function open() {
  // The file as the browser runs it: a classic script, not a module.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const run = new Function(script) as () => void;
  run();
}

const shown = () => document.documentElement.dataset["theme"];
const barColor = () => document.querySelector('meta[name="theme-color"]')?.getAttribute("content");

beforeEach(() => {
  dark = false;
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return dark;
    },
    addEventListener: (_: string, listener: () => void) => {
      deviceChanged = listener;
    },
  }));
  document.head.innerHTML = '<meta name="theme-color" content="#ffffff" />';
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset["theme"];
  delete window.talkTheme;
});

describe("theme", () => {
  it("is loaded before the application, so nothing flashes", () => {
    expect(page.indexOf('<script src="/theme.js">')).toBeGreaterThan(-1);
    expect(page.indexOf('<script src="/theme.js">')).toBeLessThan(page.indexOf("</head>"));
  });

  it("follows the device by default, also when it changes", () => {
    dark = true;
    open();
    expect(shown()).toBe("dark");
    expect(barColor()).toBe("#100f0e");
    dark = false;
    deviceChanged();
    expect(shown()).toBe("light");
    expect(barColor()).toBe("#ffffff");
  });

  it("keeps a chosen theme at the next opening, whatever the device says", () => {
    open();
    window.talkTheme?.("dark");
    delete document.documentElement.dataset["theme"];
    open();
    deviceChanged();
    expect(shown()).toBe("dark");
    window.talkTheme?.("auto");
    expect(shown()).toBe("light");
  });
});

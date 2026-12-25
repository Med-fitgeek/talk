import corpus from "virtual:corpus";
import { expect, test } from "vitest";

import { quotation } from "./tie.ts";

/** What the pull-quote shows: the style adds the marks around a marked text. */
function shown(source: string) {
  const { text, marked } = quotation(source);
  return marked ? `« ${text} »` : text;
}

test("a quote written with its marks is not marked twice", () => {
  expect(shown("« Tu rentres tard. »")).toBe("« Tu rentres tard. »");
});

test("a dialogue keeps its own marks and gets none around it", () => {
  const dialogue = "Ta sœur : « Encore toi ? » Toi : « Encore moi. »";
  expect(shown(dialogue)).toBe(dialogue);
});

test("two quotes in a row are a dialogue, not one quote", () => {
  expect(shown("« Encore toi ? » « Encore moi. »")).toBe("« Encore toi ? » « Encore moi. »");
});

test("a bare sentence is marked", () => {
  expect(shown("Mon sac pèse une tonne.")).toBe("« Mon sac pèse une tonne. »");
});

test("no quote of any lesson doubles its marks", () => {
  const quotes = corpus.flatMap((entry) =>
    entry.kind === "lesson"
      ? [entry.trap, ...entry.recognize].flatMap(({ quote }) => (quote ? [quote] : []))
      : [],
  );
  expect(quotes.length).toBeGreaterThan(10);
  for (const quote of quotes) {
    expect(shown(quote)).not.toMatch(/«\s*«|»\s*»/);
    // Outer marks only around a text that has none of its own.
    if (quotation(quote).marked) expect(quotation(quote).text).not.toMatch(/[«»]/);
  }
});

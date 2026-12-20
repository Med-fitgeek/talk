import { expect, test } from "vitest";

import { parsePartialJson } from "./partial-json.ts";

test("parses complete JSON", () => {
  expect(parsePartialJson('{"a": 1, "b": [true]}')).toEqual({ a: 1, b: [true] });
});

test("closes what is still open, keeping a string cut mid-way", () => {
  expect(
    parsePartialJson('{"criteria": {"pertinence": {"score": 2, "justification": "Répond à l'),
  ).toEqual({ criteria: { pertinence: { score: 2, justification: "Répond à l" } } });
});

test("drops a key that has no value yet", () => {
  expect(parsePartialJson('{"a": 1, "b"')).toEqual({ a: 1 });
  expect(parsePartialJson('{"a": 1, "b": ')).toEqual({ a: 1 });
  expect(parsePartialJson('{"a": 1, "bc')).toEqual({ a: 1 });
});

test("drops a literal cut mid-way and a trailing comma", () => {
  expect(parsePartialJson('{"a": [1, 2,')).toEqual({ a: [1, 2] });
  expect(parsePartialJson('{"a": 1, "flag": tr')).toEqual({ a: 1 });
});

test("keeps escaped quotes inside strings", () => {
  expect(parsePartialJson('{"t": "il dit \\"non')).toEqual({ t: 'il dit "non' });
});

test("an empty or unreadable start gives undefined", () => {
  expect(parsePartialJson("")).toBeUndefined();
  expect(parsePartialJson("  ")).toBeUndefined();
});

import { expect, test } from "vitest";

import { costMicroUsd, isPriced } from "./pricing.ts";

test("prices each part of the usage per model and rounds up", () => {
  expect(
    costMicroUsd([
      {
        model: "claude-sonnet-5-5",
        inputTokens: 1000,
        outputTokens: 200,
        cacheReadTokens: 3000,
        cacheWriteTokens: 0,
      },
    ]),
  ).toBe(1000 * 2 + 200 * 10 + Math.ceil(3000 * 0.1));
});

test("adds the fallback model's own usage", () => {
  const usage = { inputTokens: 100, outputTokens: 10, cacheReadTokens: 0, cacheWriteTokens: 0 };
  expect(
    costMicroUsd([
      { model: "claude-sonnet-5-5", ...usage },
      { model: "claude-sonnet-5", ...usage },
    ]),
  ).toBe(2 * (100 * 2 + 10 * 10));
});

test("refuses unknown models", () => {
  expect(isPriced("claude-unknown")).toBe(false);
  expect(() =>
    costMicroUsd([
      {
        model: "claude-unknown",
        inputTokens: 1,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
      },
    ]),
  ).toThrow();
});

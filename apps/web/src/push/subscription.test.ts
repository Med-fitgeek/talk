import { describe, expect, test } from "vitest";

import { base64UrlToBytes, pushSupport } from "./subscription.ts";

describe("pushSupport", () => {
  const full = { hasServiceWorker: true, hasPushManager: true, hasNotification: true };
  test("supported when the APIs exist", () => {
    expect(pushSupport({ ...full, isIos: true, isStandalone: true })).toBe("supported");
  });
  test("asks iPhone users to install first", () => {
    expect(pushSupport({ ...full, hasPushManager: false, isIos: true, isStandalone: false })).toBe(
      "install-first",
    );
  });
  test("unsupported elsewhere", () => {
    expect(pushSupport({ ...full, hasPushManager: false, isIos: false, isStandalone: false })).toBe(
      "unsupported",
    );
  });
});

test("decodes a base64url VAPID key", () => {
  expect([...base64UrlToBytes("AQID_-8")]).toEqual([1, 2, 3, 255, 239]);
});

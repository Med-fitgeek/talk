import { expect, test } from "vitest";

import { notificationFor } from "./notification.ts";

test("uses the French text for each kind", () => {
  expect(notificationFor({ kind: "daily" }).title).toBe("C'est l'heure de Talk");
  expect(notificationFor({ kind: "test" }).body).toContain("test");
});

test("falls back to the daily text on an unknown payload", () => {
  expect(notificationFor("garbage")).toEqual(notificationFor({ kind: "daily" }));
});

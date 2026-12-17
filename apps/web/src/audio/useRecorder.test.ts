import { expect, test } from "vitest";

import { pickMimeType } from "./useRecorder.ts";

test("prefers WebM Opus, then MP4 AAC for Safari", () => {
  expect(pickMimeType(() => true)).toBe("audio/webm;codecs=opus");
  expect(pickMimeType((t) => t.startsWith("audio/mp4"))).toBe("audio/mp4;codecs=mp4a.40.2");
  expect(pickMimeType(() => false)).toBeUndefined();
});

import { expect, test } from "vitest";

import { mergeElisions } from "./speech-to-text.ts";

test("glues French elisions split by Whisper", () => {
  expect(
    mergeElisions([
      { word: "pas", startMs: 1300, endMs: 1780 },
      { word: "d", startMs: 1780, endMs: 2100 },
      { word: "'accord,", startMs: 2100, endMs: 2380 },
      { word: "l", startMs: 2400, endMs: 2500 },
      { word: "’idée", startMs: 2500, endMs: 2900 },
    ]),
  ).toEqual([
    { word: "pas", startMs: 1300, endMs: 1780 },
    { word: "d'accord,", startMs: 1780, endMs: 2380 },
    { word: "l’idée", startMs: 2400, endMs: 2900 },
  ]);
});

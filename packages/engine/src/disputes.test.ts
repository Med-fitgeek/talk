import { type Attempt, DisputeExport } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { disputeExport } from "./disputes.ts";

const attempt = (minute: number, over: Partial<Attempt> = {}): Attempt => ({
  id: `00000000-0000-4000-8000-0000000000${String(10 + minute)}`,
  profileId: "00000000-0000-4000-8000-000000000001",
  createdAt: new Date(Date.UTC(2027, 0, 1, 9, minute)),
  updatedAt: new Date(Date.UTC(2027, 0, 1, 9, minute)),
  sessionId: null,
  exerciseType: "flash-drill",
  itemIds: ["scenario.x"],
  prompt: { situation: "Une réplique.", instruction: "", constraints: [] },
  answerMode: "text",
  answerText: "Une réponse.",
  transcript: null,
  metrics: { latencyMs: 2000, wordsPerMinute: null },
  evaluation: { note: 1 },
  selfEvaluation: null,
  disputed: true,
  promptVersion: "repartie-evaluate@2",
  rubricVersion: "repartie-v1",
  model: "m",
  ...over,
});
const now = new Date("2027-01-02T00:00:00.000Z");

describe("disputeExport", () => {
  test("holds only marked attempts that were evaluated, without the learner's ids", () => {
    const file = disputeExport(
      [attempt(2), attempt(1, { disputed: false }), attempt(3, { evaluation: null })],
      now,
    );
    expect(DisputeExport.parse(file).cases).toHaveLength(1);
    expect(JSON.stringify(file)).not.toContain("00000000-");
  });

  test("gives a turn of a joute with the whole exchange", () => {
    const turn = (n: number, disputed: boolean) =>
      attempt(n, {
        exerciseType: "joute",
        disputed,
        joute: { id: "00000000-0000-4000-8000-000000000099", turn: n, turns: 4 },
        prompt: { situation: `Réplique ${String(n)}`, instruction: "", constraints: [] },
        answerText: `Réponse ${String(n)}`,
      });
    const [found] = disputeExport([turn(2, true), turn(1, false)], now).cases;
    expect(found?.joute).toEqual({
      turn: 2,
      turns: 4,
      exchanges: [
        { line: "Réplique 1", answer: "Réponse 1" },
        { line: "Réplique 2", answer: "Réponse 2" },
      ],
    });
  });
});

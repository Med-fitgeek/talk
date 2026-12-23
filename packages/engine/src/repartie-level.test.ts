import { ASSESSMENT_CONSTRAINT, type Attempt, type CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { nextRepartieLevel, repartieConditions } from "./repartie-level.ts";
import type { ReviewState } from "./review.ts";

const IDS = ["a", "b", "c", "d", "e"].map((n) => `technique.${n}`);
const corpus = [
  ...IDS.map((id) => ({
    kind: "technique",
    id,
    module: "repartie",
    level: 1,
    status: "validated",
  })),
  { kind: "technique", id: "technique.f", module: "repartie", level: 2, status: "validated" },
] as unknown as CorpusEntry[];

const acquired = (ids: string[], status = "acquired") =>
  ids.map((itemId) => ({ itemId, cardType: "example-to-technique", status })) as ReviewState[];

interface Drill {
  score?: number;
  latencyMs?: number | null;
  register?: string;
  id?: string;
  constraints?: string[];
  answerText?: string;
  evaluated?: boolean;
  effet?: number;
}

let clock = 0;
/** A training drill, graded `score` on the four criteria, answered in 2 s unless said. */
function drill({
  score = 2,
  latencyMs = 6000,
  register = "pro-assertif",
  id = "scenario.x",
  constraints = [],
  answerText = "Oui.",
  evaluated = true,
  effet = score,
}: Drill = {}): Attempt {
  const grade = (value: number) => ({ score: value, justification: "Note." });
  return {
    exerciseType: "flash-drill",
    itemIds: [id],
    createdAt: new Date(Date.UTC(2026, 11, 1, 0, 0, clock++)),
    prompt: {
      situation: "",
      instruction: "",
      constraints: [`register:${register}`, "timeLimitSeconds:20", ...constraints],
    },
    answerText,
    metrics: { latencyMs, wordsPerMinute: null },
    evaluation: evaluated
      ? {
          rubricVersion: "repartie-v1",
          criteria: {
            pertinence: grade(score),
            ton: grade(score),
            concision: grade(score),
            effet: grade(effet),
          },
          detectedTechniques: [],
          strength: "Bien.",
          improvement: "Plus court.",
          modelAnswers: [
            { technique: "technique.a", text: "x" },
            { technique: "technique.b", text: "y" },
          ],
          privacyFlag: false,
        }
      : null,
  } as unknown as Attempt;
}
const drills = (n: number, options?: Drill) => Array.from({ length: n }, () => drill(options));

const joute = (id: string, turns = 4, played = turns) =>
  Array.from(
    { length: played },
    (_, i) =>
      ({
        exerciseType: "joute",
        joute: { id, turn: i + 1, turns },
        prompt: { constraints: [] },
      }) as unknown as Attempt,
  );

const level = (
  current: number,
  attempts: Attempt[],
  states: ReviewState[] = acquired(IDS),
): number => nextRepartieLevel({ corpus, level: current, attempts, states });

describe('repartie levels (F-24, 01-repartie.md, "Calcul des conditions")', () => {
  test("level 2 needs the five techniques acquired and a mean of 2 on the last ten drills", () => {
    // Rapidité: 6 s out of 20 is a 2.
    expect(level(1, drills(10))).toBe(2);
    expect(level(1, drills(9))).toBe(1);
    expect(level(1, drills(10), acquired(IDS.slice(1)))).toBe(1);
    expect(level(1, drills(10), [...acquired(IDS.slice(1)), ...acquired(IDS, "recognized")])).toBe(
      1,
    );
    expect(level(1, drills(10, { score: 1 }))).toBe(1);
    // Only the last ten count.
    expect(level(1, [...drills(10, { score: 0 }), ...drills(10)])).toBe(2);
  });

  test("counts Rapidité in the mean", () => {
    // Four grades of 2 and a speed of 1 (15 s of 20): 1.8.
    expect(level(1, drills(10, { latencyMs: 15_000 }))).toBe(1);
    // An unmeasured speed is left out.
    expect(level(1, drills(10, { latencyMs: null }))).toBe(2);
  });

  test("leaves out tests, the notebook, unevaluated drills and joutes", () => {
    const others = [
      ...drills(3, { constraints: [ASSESSMENT_CONSTRAINT] }),
      ...drills(3, { id: "carnet.k.1" }),
      ...drills(3, { evaluated: false }),
      ...joute("j"),
    ];
    expect(level(1, [...drills(7), ...others])).toBe(1);
  });

  test("level 3 needs a median delay under 4 s on ten answered drills, and three joutes", () => {
    const fast = drills(10, { latencyMs: 3000, evaluated: false });
    const joutes = [...joute("1"), ...joute("2"), ...joute("3")];
    expect(level(2, [...fast, ...joutes])).toBe(3);
    expect(level(2, [...fast, ...joute("1"), ...joute("2"), ...joute("3", 4, 3)])).toBe(2);
    expect(level(2, [...drills(10, { latencyMs: 4000 }), ...joutes])).toBe(2);
    expect(level(2, [...drills(10, { latencyMs: 100, answerText: "" }), ...joutes])).toBe(2);
  });

  test("level 4 looks at informal drills, level 5 at the effect of humour drills", () => {
    expect(level(3, drills(10, { register: "informel" }))).toBe(4);
    expect(level(3, drills(10))).toBe(3);
    expect(level(4, drills(10, { register: "humour", score: 0, effet: 2 }))).toBe(5);
    expect(level(4, drills(10, { register: "humour", score: 3, effet: 1 }))).toBe(4);
  });

  test("opens one level at a time, never closes one, and stops at 5", () => {
    const enough = [
      ...drills(10, { latencyMs: 1000 }),
      ...joute("1"),
      ...joute("2"),
      ...joute("3"),
    ];
    expect(level(1, enough)).toBe(2);
    expect(level(3, [], [])).toBe(3);
    expect(level(5, enough)).toBe(5);
    expect(repartieConditions({ corpus, level: 5, attempts: enough, states: [] })).toEqual([]);
  });

  test("says what is left to do", () => {
    expect(
      repartieConditions({
        corpus,
        level: 1,
        attempts: drills(4),
        states: acquired(IDS.slice(2)),
      }),
    ).toEqual([
      { kind: "techniques", done: 3, target: 5, met: false },
      { kind: "score", register: null, drills: 4, mean: 2, met: false },
    ]);
  });
});

describe("what counts since the level opened", () => {
  const joutes = () => [...joute("1"), ...joute("2"), ...joute("3")];
  /** Stamps the turns of joutes, which the fixture leaves undated. */
  const at = (attempts: Attempt[], createdAt: Date) => attempts.map((a) => ({ ...a, createdAt }));
  const opened = new Date(Date.UTC(2027, 0, 1));
  const before = new Date(Date.UTC(2026, 11, 20));
  const after = new Date(Date.UTC(2027, 0, 2));
  const fast = (createdAt: Date) => at(drills(10, { latencyMs: 1000 }), createdAt);
  const since = (attempts: Attempt[]) =>
    nextRepartieLevel({ corpus, level: 2, attempts, states: [], since: opened });

  test("level 3 does not open on what was done before level 2", () => {
    const earlier = [...fast(before), ...at(joutes(), before)];
    expect(since(earlier)).toBe(2);
    expect(since([...earlier, ...fast(after)])).toBe(2);
    expect(since([...earlier, ...at(joutes(), after)])).toBe(2);
    expect(since([...earlier, ...fast(after), ...at(joutes(), after)])).toBe(3);
  });

  test("a joute begun before the level opened does not count", () => {
    const turns = joute("3");
    const straddling = [...at(turns.slice(0, 1), before), ...at(turns.slice(1), after)];
    const two = at([...joute("1"), ...joute("2")], after);
    expect(since([...fast(after), ...two, ...straddling])).toBe(2);
  });

  test("keeps the techniques acquired before", () => {
    expect(
      repartieConditions({
        corpus,
        level: 1,
        attempts: [],
        states: acquired(IDS),
        since: opened,
      })[0],
    ).toMatchObject({ kind: "techniques", met: true });
  });
});

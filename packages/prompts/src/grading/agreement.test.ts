import { describe, expect, test } from "vitest";

import { type Grades, agreementWithUser, mergeGrades } from "./agreement.ts";

// specs/docs/content-validation.md, section 4.
describe("mergeGrades", () => {
  test("within 1 point on every criterion: the mean rounded down, the stricter grade", () => {
    expect(
      mergeGrades(
        { pertinence: 2, ton: 3, concision: 1, effet: 2 },
        { pertinence: 3, ton: 3, concision: 2, effet: 1 },
      ),
    ).toEqual({ kind: "merged", grades: { pertinence: 2, ton: 3, concision: 1, effet: 1 } });
  });

  test("2 points apart or more on any criterion: escalated to the user, with those criteria", () => {
    expect(
      mergeGrades(
        { pertinence: 1, ton: 3, concision: 2, effet: 0 },
        { pertinence: 3, ton: 3, concision: 2, effet: 2 },
      ),
    ).toEqual({ kind: "escalated", criteria: ["pertinence", "effet"] });
  });

  test("a criterion only one grader gave is escalated too", () => {
    expect(
      mergeGrades(
        { pertinence: 2, ton: 2, concision: 2, effet: 2, technique: 2 },
        { pertinence: 2, ton: 2, concision: 2, effet: 2 },
      ),
    ).toEqual({ kind: "escalated", criteria: ["technique"] });
  });
});

describe("agreementWithUser", () => {
  const same = { pertinence: 2, ton: 2, concision: 2, effet: 2 };
  const anchor = (id: string, user: Grades, a: Grades, b: Grades = a) => ({ id, user, a, b });

  test("counts the user's criteria whose merged grade is within 1 point", () => {
    const result = agreementWithUser([
      anchor("a1", same, { ...same, concision: 3 }),
      anchor("a2", same, { ...same, pertinence: 0 }),
    ]);
    // a2 pertinence is 2 points off: 7 of 8 criteria within 1 point.
    expect(result).toMatchObject({ compared: 8, withinOne: 7, rate: 0.875, pass: false });
    expect(result.offByTwo).toEqual([{ id: "a2", criterion: "pertinence", user: 2, merged: 0 }]);
  });

  test("passes at 90 % with no Ton or Effet 2 points off", () => {
    const anchors = Array.from({ length: 5 }, (_, i) => anchor(`a${String(i)}`, same, same));
    anchors.push(anchor("a5", same, { ...same, concision: 0 }));
    const result = agreementWithUser(anchors);
    expect(result.rate).toBeCloseTo(23 / 24);
    expect(result.pass).toBe(true);
  });

  test("fails on any Ton or Effet 2 points off, even above 90 %", () => {
    const anchors = Array.from({ length: 9 }, (_, i) => anchor(`a${String(i)}`, same, same));
    anchors.push(anchor("a9", same, { ...same, effet: 0 }));
    const result = agreementWithUser(anchors);
    expect(result.rate).toBeGreaterThanOrEqual(0.9);
    expect(result.tonOrEffetOffByTwo).toBe(1);
    expect(result.pass).toBe(false);
  });

  test("an escalated anchor has no retained grade: its criteria count as misses", () => {
    const result = agreementWithUser([
      anchor("a1", same, { ...same, ton: 0 }, { ...same, ton: 3 }),
    ]);
    expect(result.escalated).toEqual([{ id: "a1", criteria: ["ton"] }]);
    expect(result).toMatchObject({ compared: 4, withinOne: 0 });
  });

  test("only the criteria the user graded are compared", () => {
    const result = agreementWithUser([anchor("a1", same, { ...same, technique: 2 })]);
    expect(result.compared).toBe(4);
  });
});

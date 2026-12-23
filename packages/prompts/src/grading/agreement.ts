// Blind double grading of anchors (specs/docs/content-validation.md, sections 4 and 5). The two
// graders run as Claude Code subagents (grade-anchors skill); this only merges and scores grades.

export const CRITERIA = ["pertinence", "ton", "concision", "effet", "technique"] as const;
export type Criterion = (typeof CRITERIA)[number];
export type Grades = Partial<Record<Criterion, number>>;

export type Merge<Key extends string = Criterion> =
  { kind: "merged"; grades: Partial<Record<Key, number>> } | { kind: "escalated"; criteria: Key[] };

/** Within 1 point on every criterion: mean rounded down. Otherwise the anchor goes to the user. */
export function mergeGrades<Key extends string = Criterion>(
  a: Partial<Record<Key, number>>,
  b: Partial<Record<Key, number>>,
  criteria: readonly Key[] = CRITERIA as readonly string[] as readonly Key[],
): Merge<Key> {
  const grades: Partial<Record<Key, number>> = {};
  const apart: Key[] = [];
  for (const criterion of criteria) {
    const x = a[criterion];
    const y = b[criterion];
    if (x === undefined && y === undefined) continue;
    if (x === undefined || y === undefined || Math.abs(x - y) >= 2) apart.push(criterion);
    else grades[criterion] = Math.floor((x + y) / 2);
  }
  return apart.length > 0 ? { kind: "escalated", criteria: apart } : { kind: "merged", grades };
}

export interface GradedAnchor<Key extends string = Criterion> {
  id: string;
  /** The user's reference grades. */
  user: Partial<Record<Key, number>>;
  /** The two blind graders. */
  a: Partial<Record<Key, number>>;
  b: Partial<Record<Key, number>>;
}

export interface Agreement<Key extends string = Criterion> {
  /** Criteria the user graded, over all anchors. */
  compared: number;
  /** Those whose retained grade is within 1 point of the user's. */
  withinOne: number;
  rate: number;
  offByTwo: { id: string; criterion: Key; user: number; merged: number }[];
  tonOrEffetOffByTwo: number;
  /** Anchors the graders disagreed on: no retained grade, so their criteria count as misses. */
  escalated: { id: string; criteria: Key[] }[];
  merged: { id: string; grades: Partial<Record<Key, number>> }[];
  pass: boolean;
}

/** Section 5 thresholds for the graders. */
export const MIN_AGREEMENT = 0.9;

/** Agreement check: how the merged blind grades compare with the user's on the reference set. */
export function agreementWithUser<Key extends string = Criterion>(
  anchors: readonly GradedAnchor<Key>[],
  criteria: readonly Key[] = CRITERIA as readonly string[] as readonly Key[],
): Agreement<Key> {
  let compared = 0;
  let withinOne = 0;
  const offByTwo: Agreement<Key>["offByTwo"] = [];
  const escalated: Agreement<Key>["escalated"] = [];
  const merged: Agreement<Key>["merged"] = [];
  for (const { id, user, a, b } of anchors) {
    const merge = mergeGrades(a, b, criteria);
    if (merge.kind === "escalated") escalated.push({ id, criteria: merge.criteria });
    else merged.push({ id, grades: merge.grades });
    for (const criterion of criteria) {
      const expected = user[criterion];
      if (expected === undefined) continue;
      compared += 1;
      if (merge.kind === "escalated") continue;
      const got = merge.grades[criterion];
      if (got === undefined) continue;
      if (Math.abs(got - expected) <= 1) withinOne += 1;
      else offByTwo.push({ id, criterion, user: expected, merged: got });
    }
  }
  const rate = compared === 0 ? 0 : withinOne / compared;
  const tonOrEffetOffByTwo = offByTwo.filter(
    (o) => (o.criterion as string) === "ton" || (o.criterion as string) === "effet",
  ).length;
  return {
    compared,
    withinOne,
    rate,
    offByTwo,
    tonOrEffetOffByTwo,
    escalated,
    merged,
    pass: rate >= MIN_AGREEMENT && tonOrEffetOffByTwo === 0,
  };
}

// F-24: the conditions that open the next repartie level (specs/docs/modules/01-repartie.md,
// "Calcul des conditions"), from what is stored on the device.
import {
  ASSESSMENT_CONSTRAINT,
  type Attempt,
  type CorpusEntry,
  type Register,
  RepartieEvaluation,
} from "@talk/shared";

import { completedJouteIds } from "./joute.ts";
import { rapiditeScore } from "./rapidite.ts";
import type { ReviewState } from "./review.ts";
import { TECHNIQUE_CARD_TYPE } from "./technique-review.ts";

export const MAX_REPARTIE_LEVEL = 5;
const DRILLS = 10;
const SCORE = 2;
const DELAY_MS = 4000;
const JOUTES = 3;

export type LevelCondition =
  | { kind: "techniques" | "joutes"; done: number; target: number; met: boolean }
  /** Mean grade of the last drills, of one register or of all. */
  | {
      kind: "score" | "effect";
      register: Register | null;
      drills: number;
      mean: number | null;
      met: boolean;
    }
  | { kind: "delay"; drills: number; medianMs: number | null; met: boolean };

export interface RepartieLevelInput {
  corpus: readonly CorpusEntry[];
  level: number;
  attempts: readonly Attempt[];
  states: readonly Pick<ReviewState, "itemId" | "cardType" | "status">[];
  /** When the current level opened: only what was done since counts. Everything without it. */
  since?: Date | undefined;
}

const constraint = ({ prompt }: Attempt, name: string) =>
  prompt.constraints.find((c) => c.startsWith(`${name}:`))?.slice(name.length + 1);

/** Training drills on scenarios of the corpus, latest first: no test, notebook or joute. */
function trainingDrills(attempts: readonly Attempt[]): Attempt[] {
  return attempts
    .filter(
      (a) =>
        a.exerciseType === "flash-drill" &&
        a.itemIds[0]?.startsWith("scenario.") === true &&
        !a.prompt.constraints.includes(ASSESSMENT_CONSTRAINT),
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/** Every grade of an evaluated drill, Rapidité included when it was measured. */
function gradesOf(attempt: Attempt): { all: number[]; effet: number } | null {
  const criteria = RepartieEvaluation.safeParse(attempt.evaluation).data?.criteria;
  if (!criteria) return null;
  const speed = rapiditeScore({
    answered: attempt.answerText !== "",
    latencyMs: attempt.metrics.latencyMs,
    timeLimitSeconds: Number(constraint(attempt, "timeLimitSeconds") ?? 20),
  });
  const graded = Object.values(criteria).flatMap((c) => (c ? [c.score] : []));
  return { all: speed === null ? graded : [...graded, speed], effet: criteria.effet.score };
}

const mean = (values: readonly number[]) =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

function scoreCondition(
  drills: readonly Attempt[],
  kind: "score" | "effect",
  register: Register | null,
): LevelCondition {
  const last = drills
    .filter((a) => register === null || constraint(a, "register") === register)
    .flatMap((a) => gradesOf(a) ?? [])
    .slice(0, DRILLS);
  const value = mean(last.flatMap((g) => (kind === "effect" ? [g.effet] : g.all)));
  const met = last.length === DRILLS && value !== null && value >= SCORE;
  return { kind, register, drills: last.length, mean: value, met };
}

function techniques({ corpus, states }: RepartieLevelInput): LevelCondition {
  const basics = corpus.filter(
    (e) =>
      e.kind === "technique" &&
      e.module === "repartie" &&
      e.status === "validated" &&
      e.level === 1 &&
      e.requires === undefined,
  );
  const acquired = new Set(
    states
      .filter((s) => s.cardType === TECHNIQUE_CARD_TYPE && s.status === "acquired")
      .map((s) => s.itemId),
  );
  const done = basics.filter((t) => acquired.has(t.id)).length;
  return {
    kind: "techniques",
    done,
    target: basics.length,
    met: basics.length > 0 && done === basics.length,
  };
}

function delay(drills: readonly Attempt[]): LevelCondition {
  const last = drills
    .flatMap((a) =>
      a.answerText !== "" && a.metrics.latencyMs !== null ? [a.metrics.latencyMs] : [],
    )
    .slice(0, DRILLS)
    .sort((a, b) => a - b);
  const median = mean(
    last.slice(Math.floor((last.length - 1) / 2), Math.floor(last.length / 2) + 1),
  );
  const met = last.length === DRILLS && median !== null && median < DELAY_MS;
  return { kind: "delay", drills: last.length, medianMs: median, met };
}

/** What the next level asks, and where the learner stands; nothing at the last level. */
export function repartieConditions(input: RepartieLevelInput): LevelCondition[] {
  const { since } = input;
  // Techniques acquired before stay acquired; drills and joutes start over at each level.
  const attempts = since ? input.attempts.filter((a) => a.createdAt > since) : input.attempts;
  const drills = trainingDrills(attempts);
  switch (input.level) {
    case 1:
      return [techniques(input), scoreCondition(drills, "score", null)];
    case 2: {
      const done = completedJouteIds(attempts).length;
      return [delay(drills), { kind: "joutes", done, target: JOUTES, met: done >= JOUTES }];
    }
    case 3:
      return [scoreCondition(drills, "score", "informel")];
    case 4:
      return [scoreCondition(drills, "effect", "humour")];
    default:
      return [];
  }
}

/** The level after this check: one more when everything is met, never less. */
export function nextRepartieLevel(input: RepartieLevelInput): number {
  const conditions = repartieConditions(input);
  const met = conditions.length > 0 && conditions.every((c) => c.met);
  return met ? Math.min(input.level + 1, MAX_REPARTIE_LEVEL) : input.level;
}

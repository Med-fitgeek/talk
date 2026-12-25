// T4.1a, F-50: the daily session ("Composition d'une session quotidienne" and "Règles précises" in
// specs/docs/pedagogy.md). The plan says what to do and how many; each exercise is still drawn
// when it starts (pickFlashDrill, pickTopic, pickProduction).
import {
  type Attempt,
  type CorpusEntry,
  JouteTurnEvaluation,
  type NotionPathData,
  ProductionEvaluation,
  type ProductionType,
  type Profile,
  RepartieEvaluation,
  type ReviewLogData,
  type Session,
  type SessionPlan,
  type SessionStep,
  StructurationEvaluation,
} from "@talk/shared";

import { pickFlashDrill } from "./flash-drill.ts";
import { pickPersona } from "./joute.ts";
import { DISCOVERY_STEPS, NOTION_STEPS, lessonOf, unfinishedNotion } from "./notion.ts";
import { producibleItems } from "./production.ts";
import { cardsLeftToday } from "./session-progress.ts";
import { REVIEW_CARD_TYPES, type ReviewItem, planReviews } from "./review-session.ts";
import { type ReviewState, parisDayOf } from "./review.ts";
import { capConcision, pickTopic, presentedFramework } from "./speaking.ts";
import { unlockedTechniqueIds } from "./unlock.ts";

const PRODUCTIONS = 3;
const DRILLS: Record<SessionPlan["minutes"], number> = { 10: 4, 15: 6 };

export interface ComposeSessionInput {
  minutes: SessionPlan["minutes"];
  corpus: readonly CorpusEntry[];
  /** What the learner's levels give access to; each kind in its order of introduction. */
  items: readonly ReviewItem[];
  states: readonly ReviewState[];
  levels: Profile["levels"];
  /** Card answers already given; those of today count towards the daily limit. */
  log: readonly Pick<ReviewLogData, "itemId" | "cardType" | "reviewedAt" | "firstPresentation">[];
  /** Of the last session that did its production step (lastProductionType). */
  lastProduction: ProductionType | null;
  /** Of the last session that did its repartie step (lastRepartieFormat). */
  lastRepartie: RepartieFormat | null;
  /** How far each notion's path was taken (ADR 0019). */
  notionPaths?: readonly NotionPathData[];
  now: Date;
}

/** What the repartie step is made of. */
export type RepartieFormat = "drills" | "joute";

/** Today's plan, fixed when the session is created. A step without content is left out. */
export function composeSession(input: ComposeSessionInput): SessionPlan {
  // A day with a notion that has a lesson holds its whole path, and no production (ADR 0019).
  const notion = notionOfTheDay(input);
  const steps = notion
    ? [warmup(input, notion.itemId), notion, repartie(input)]
    : [warmup(input), production(input), repartie(input)];
  return { minutes: input.minutes, steps: steps.filter((step) => step !== null) };
}

/** The unfinished path, else the new notion when it has a lesson. */
function notionOfTheDay({
  corpus,
  items,
  states,
  notionPaths = [],
  now,
}: ComposeSessionInput): Extract<SessionStep, { kind: "notion" }> | null {
  const unfinished = unfinishedNotion({ corpus, items, states, paths: notionPaths });
  const itemId = unfinished ?? planReviews({ items, states, now }).newItemId;
  if (itemId === null || lessonOf(corpus, itemId) === null) return null;
  const done = notionPaths.find((path) => path.itemId === itemId)?.done ?? 0;
  return { kind: "notion", itemId, count: NOTION_STEPS.length, done };
}

/** With `notionId`, the session's notion has its own step: the warm-up introduces none. */
function warmup(
  { items, states, log, now }: ComposeSessionInput,
  notionId?: string,
): SessionStep | null {
  const limit = cardsLeftToday(log, now);
  const plan = planReviews({ items, states, now, limit });
  const item = notionId === undefined ? items.find((i) => i.id === plan.newItemId) : undefined;
  if (plan.cards.length === 0 && !item) return null;
  return {
    kind: "warmup",
    cards: plan.cards.map(({ itemId, cardType }) => ({ itemId, cardType })),
    newItem: item ? { itemId: item.id, cardTypes: [...REVIEW_CARD_TYPES[item.kind]] } : null,
    done: [],
  };
}

/** The type that was not used last; the other one if it has nothing to offer. */
function production(input: ComposeSessionInput): SessionStep | null {
  const { corpus, items, states, levels, lastProduction, now } = input;
  const frameworks = items.filter((item) => item.kind === "framework");
  const hasTalk =
    presentedFramework(frameworks, states) !== null &&
    // Only whether there is a topic: which one is drawn when the step starts.
    pickTopic({ corpus, level: levels.structuration, recentTopicIds: [], random: () => 0 }) !==
      null;
  const count: Record<ProductionType, number> = {
    talk: hasTalk ? 1 : 0,
    items: Math.min(PRODUCTIONS, producibleItems(items, states, now).length),
  };
  const order: ProductionType[] = lastProduction === "talk" ? ["items", "talk"] : ["talk", "items"];
  const type = order.find((t) => count[t] > 0);
  return type ? { kind: "production", type, count: count[type], done: 0 } : null;
}

/** Drills; from level 2 they alternate with a joute (ADR 0013). */
function repartie(input: ComposeSessionInput): SessionStep | null {
  const { minutes, corpus, states, levels, lastRepartie } = input;
  const level = levels.repartie;
  const drill = pickFlashDrill({
    corpus,
    level,
    recentScenarioIds: [],
    unlockedTechniqueIds: unlockedTechniqueIds(corpus, states),
    random: () => 0,
  });
  const hasJoute =
    level >= 2 && pickPersona({ corpus, level, recentPersonaIds: [], random: () => 0 }) !== null;
  if (hasJoute && (lastRepartie !== "joute" || !drill)) {
    return { kind: "repartie", format: "joute", count: 1, done: 0 };
  }
  return drill ? { kind: "repartie", count: DRILLS[minutes], done: 0 } : null;
}

export type DailySession<S> =
  { status: "new" } | { status: "resume"; session: S } | { status: "finished"; session: S };

/**
 * One daily session a day, in Paris: today's is resumed or already finished; an unfinished one
 * from an earlier day is abandoned.
 */
export function dailySession<S extends Pick<Session, "kind" | "day" | "endedAt">>(
  sessions: readonly S[],
  now: Date,
): DailySession<S> {
  const today = parisDayOf(now);
  const session = sessions.find((s) => s.kind === "daily" && s.day === today);
  if (!session) return { status: "new" };
  return { status: session.endedAt === null ? "resume" : "finished", session };
}

/** The type of the latest production step that was used, even in part; null before the first. */
export function lastProductionType(
  sessions: readonly Pick<Session, "plan" | "startedAt">[],
): ProductionType | null {
  const latestFirst = [...sessions].sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  for (const { plan } of latestFirst) {
    const step = plan.steps.find((s) => s.kind === "production");
    if (step && step.done > 0) return step.type;
  }
  return null;
}

/** The format of the latest repartie step that was used; null before the first. */
export function lastRepartieFormat(
  sessions: readonly Pick<Session, "plan" | "startedAt">[],
): RepartieFormat | null {
  const latestFirst = [...sessions].sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  for (const { plan } of latestFirst) {
    const step = plan.steps.find((s) => s.kind === "repartie");
    if (step && step.done > 0) return step.format ?? "drills";
  }
  return null;
}

export interface SummaryCriterion {
  rubricVersion: "repartie-v1" | "structuration-v1" | "production-v1";
  criterion: string;
}

export interface SessionSummary {
  done: {
    cards: number;
    notions: number;
    talks: number;
    productions: number;
    drills: number;
    joutes: number;
  };
  /** null without any evaluation. */
  strength: SummaryCriterion | null;
  weakness: (SummaryCriterion & { improvement: string }) | null;
}

type SummaryAttempt = Pick<Attempt, "answerMode" | "metrics" | "evaluation">;

interface Graded {
  rubricVersion: SummaryCriterion["rubricVersion"];
  scores: [string, number][];
  improvement: string;
}

/** The scores of an evaluated attempt, whatever its rubric; null before the evaluation. */
function graded({ answerMode, metrics, evaluation }: SummaryAttempt): Graded | null {
  const scoresOf = (criteria: Record<string, { score: number } | undefined>) =>
    Object.entries(criteria).flatMap(([name, c]): [string, number][] =>
      c ? [[name, c.score]] : [],
    );

  const drill = RepartieEvaluation.safeParse(evaluation);
  if (drill.success) {
    const { rubricVersion, criteria, improvement } = drill.data;
    return { rubricVersion, scores: scoresOf(criteria), improvement };
  }
  const turn = JouteTurnEvaluation.safeParse(evaluation);
  if (turn.success) {
    const { rubricVersion, criteria, tip } = turn.data;
    return { rubricVersion, scores: scoresOf(criteria), improvement: tip };
  }
  const talk = StructurationEvaluation.safeParse(evaluation);
  if (talk.success) {
    const { rubricVersion, criteria, concision, improvement } = talk.data;
    const { durationMs, targetMs, cutAtLimit = false } = metrics;
    const capped =
      durationMs === undefined || targetMs === undefined
        ? concision.score
        : capConcision(concision.score, { answerMode, durationMs, targetMs, cutAtLimit });
    const scores = scoresOf({ ...criteria, concision: { score: capped } });
    return { rubricVersion, scores, improvement };
  }
  const production = ProductionEvaluation.safeParse(evaluation);
  if (!production.success) return null;
  const { rubricVersion, criteria, correction, betterExample } = production.data;
  // The production rubric has no improvement line: the correction, or else the better example.
  return { rubricVersion, scores: scoresOf(criteria), improvement: correction ?? betterExample };
}

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** `attempts` are those of the session. */
export function summarizeSession(
  plan: SessionPlan,
  attempts: readonly SummaryAttempt[],
): SessionSummary {
  const done = { cards: 0, notions: 0, talks: 0, productions: 0, drills: 0, joutes: 0 };
  for (const step of plan.steps) {
    if (step.kind === "warmup") done.cards += step.done.length;
    else if (step.kind === "notion") done.notions += step.done >= DISCOVERY_STEPS ? 1 : 0;
    else if (step.kind === "repartie") {
      done[step.format === "joute" ? "joutes" : "drills"] += step.done;
    } else done[step.type === "talk" ? "talks" : "productions"] += step.done;
  }

  const evaluated = attempts.flatMap((attempt) => graded(attempt) ?? []);
  // A criterion belongs to its rubric: "concision" of a drill is not that of a talk.
  const byCriterion = new Map<
    string,
    SummaryCriterion & { grades: { score: number; overall: number; improvement: string }[] }
  >();
  for (const { rubricVersion, scores, improvement } of evaluated) {
    const overall = mean(scores.map(([, score]) => score));
    for (const [criterion, score] of scores) {
      const key = `${rubricVersion} ${criterion}`;
      const entry = byCriterion.get(key) ?? { rubricVersion, criterion, grades: [] };
      entry.grades.push({ score, overall, improvement });
      byCriterion.set(key, entry);
    }
  }
  // Best first; a stable sort, so that equal criteria never end up both strength and weakness.
  const ranked = [...byCriterion.values()].sort(
    (a, b) => mean(b.grades.map((g) => g.score)) - mean(a.grades.map((g) => g.score)),
  );
  const best = ranked[0];
  const worst = ranked.at(-1);
  if (!best || !worst) return { done, strength: null, weakness: null };
  const [lowest] = [...worst.grades].sort((a, b) => a.score - b.score || a.overall - b.overall);
  return {
    done,
    strength: { rubricVersion: best.rubricVersion, criterion: best.criterion },
    weakness: {
      rubricVersion: worst.rubricVersion,
      criterion: worst.criterion,
      improvement: lowest?.improvement ?? "",
    },
  };
}

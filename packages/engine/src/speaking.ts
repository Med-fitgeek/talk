// T3.2a, F-31: the timed speaking exercise ("PREP au MVP" in
// specs/docs/modules/02-structuration.md, ADR 0011).
import type { AnswerMode, CorpusEntry } from "@talk/shared";

import { FRAMEWORK_STEPS } from "./framework-review.ts";
import type { ReviewState } from "./review.ts";

type Framework = Extract<CorpusEntry, { kind: "framework" }>;
type Topic = Extract<CorpusEntry, { kind: "topic" }>;

/** The first framework the learner has been shown, in the order given; null before that. */
export function presentedFramework(
  frameworks: readonly Framework[],
  states: readonly ReviewState[],
): Framework | null {
  const presented = new Set(
    states
      .filter((s) => s.cardType === FRAMEWORK_STEPS && s.firstReviewedAt !== null)
      .map((s) => s.itemId),
  );
  return frameworks.find((framework) => presented.has(framework.id)) ?? null;
}

const SPOKEN_TARGET_MS = 60_000;
/** Aloud, the recording runs on past the time aimed at, up to 150 % of it. */
const SPOKEN_STOP_RATIO = 1.5;
/** In writing the time is a limit, and is not graded. */
const WRITTEN_MS = 180_000;

export interface SpeakingTime {
  /** The time aimed at; aloud, reaching it is signalled. */
  targetMs: number;
  /** The answer is cut there. */
  stopMs: number;
}

export function speakingTime(mode: AnswerMode, spokenMs: number = SPOKEN_TARGET_MS): SpeakingTime {
  return mode === "voice"
    ? { targetMs: spokenMs, stopMs: spokenMs * SPOKEN_STOP_RATIO }
    : { targetMs: WRITTEN_MS, stopMs: WRITTEN_MS };
}

/**
 * The next topic: one never used, at random; once all were used, the one used the longest ago.
 * Returns null without a validated topic at the learner's structuration level.
 */
export function pickTopic({
  corpus,
  level,
  recentTopicIds,
  random,
}: {
  corpus: readonly CorpusEntry[];
  level: number;
  /** Topics of past talks, most recent first. */
  recentTopicIds: readonly string[];
  /** Returns a number in [0, 1), like Math.random. */
  random: () => number;
}): Topic | null {
  const topics = corpus.filter(
    (entry): entry is Topic =>
      entry.kind === "topic" &&
      entry.status === "validated" &&
      entry.level <= level &&
      // Reserved for a test (ADR 0012).
      entry.form === undefined,
  );
  const unused = topics.filter((topic) => !recentTopicIds.includes(topic.id));
  if (unused.length > 0) return unused[Math.floor(random() * unused.length)] ?? null;
  const [oldest] = [...topics].sort(
    (a, b) => recentTopicIds.indexOf(b.id) - recentTopicIds.indexOf(a.id),
  );
  return oldest ?? null;
}

/**
 * ADR 0011: the app grades the time, after Claude graded the length of what was said. Aloud only:
 * at most 1 past the time aimed at, 0 when the recording was cut.
 */
export function capConcision(
  concision: number,
  {
    answerMode,
    durationMs,
    targetMs,
    cutAtLimit,
  }: { answerMode: AnswerMode; durationMs: number; targetMs: number; cutAtLimit: boolean },
): number {
  if (answerMode === "text") return concision;
  if (cutAtLimit) return 0;
  return durationMs > targetMs ? Math.min(concision, 1) : concision;
}

/** The five criteria of structuration-v1, concision after its cap. */
export interface TalkGrades {
  cadre: number;
  clarte: number;
  appuis: number;
  concision: number;
  enchainements: number;
}

export function prepScore({ cadre, clarte, appuis, concision, enchainements }: TalkGrades): number {
  return (cadre + clarte + appuis + concision + enchainements) / 5;
}

/** The time aimed at once the learner is at ease at 60 s. */
const SHORT_TARGET_MS = 30_000;
const TALKS_TO_SHORTEN = 5;
const SCORE_TO_SHORTEN = 2;

/**
 * 60 s aloud, then 30 s once the last five evaluated talks at 60 s average 2 or more. Talks at 30 s
 * are left out, so the step is not taken back.
 */
export function spokenTargetMs(
  /** Evaluated talks, most recent first. */
  talks: readonly { answerMode: AnswerMode; targetMs: number; score: number }[],
): number {
  const last = talks
    .filter((t) => t.answerMode === "voice" && t.targetMs === SPOKEN_TARGET_MS)
    .slice(0, TALKS_TO_SHORTEN);
  const mean = last.reduce((sum, t) => sum + t.score, 0) / TALKS_TO_SHORTEN;
  return last.length === TALKS_TO_SHORTEN && mean >= SCORE_TO_SHORTEN
    ? SHORT_TARGET_MS
    : SPOKEN_TARGET_MS;
}

/** ADR 0010 and 0011: a talk where the framework was followed counts towards acquiring it. */
export function isValidFrameworkProduction({ cadre }: { cadre: number }): boolean {
  return cadre >= 2;
}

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

export function speakingTime(mode: AnswerMode): SpeakingTime {
  return mode === "voice"
    ? { targetMs: SPOKEN_TARGET_MS, stopMs: SPOKEN_TARGET_MS * SPOKEN_STOP_RATIO }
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
      entry.kind === "topic" && entry.status === "validated" && entry.level <= level,
  );
  const unused = topics.filter((topic) => !recentTopicIds.includes(topic.id));
  if (unused.length > 0) return unused[Math.floor(random() * unused.length)] ?? null;
  const [oldest] = [...topics].sort(
    (a, b) => recentTopicIds.indexOf(b.id) - recentTopicIds.indexOf(a.id),
  );
  return oldest ?? null;
}

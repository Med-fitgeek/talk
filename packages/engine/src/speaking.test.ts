import type { CorpusEntry } from "@talk/shared";
import { beforeAll, describe, expect, test } from "vitest";

import { type Reviews, createReviews } from "./review.ts";
import {
  capConcision,
  isValidFrameworkProduction,
  pickTopic,
  prepScore,
  presentedFramework,
  speakingTime,
  spokenTargetMs,
} from "./speaking.ts";

type Framework = Extract<CorpusEntry, { kind: "framework" }>;

const framework = (slug: string) => ({ id: `framework.${slug}`, kind: "framework" }) as Framework;
const topic = (slug: string, level = 1, status = "validated") =>
  ({
    id: `topic.${slug}`,
    kind: "topic",
    module: "structuration",
    level,
    status,
  }) as CorpusEntry;

let reviews: Reviews;
beforeAll(async () => {
  reviews = await createReviews();
});
const monday = new Date("2026-12-21T08:00:00Z");

describe("presentedFramework (F-31: speaking opens once the framework was presented)", () => {
  const frameworks = [framework("un"), framework("deux")];
  const card = (itemId: string) =>
    reviews.newReviewState({ itemId, cardType: "framework-steps", now: monday });

  test("is none before any framework card was answered", () => {
    expect(presentedFramework(frameworks, [])).toBeNull();
    expect(presentedFramework(frameworks, [card("framework.un")])).toBeNull();
  });

  test("is the first one presented, whatever its status, in the roadmap order", () => {
    const states = [
      reviews.recordReview(card("framework.deux"), "again", monday),
      reviews.recordReview(card("framework.un"), "again", monday),
    ];
    expect(presentedFramework(frameworks, states)?.id).toBe("framework.un");
  });
});

describe("speakingTime (ADR 0011)", () => {
  test("aloud: 60 s aimed, the recording cut at 150 %", () => {
    expect(speakingTime("voice")).toEqual({ targetMs: 60_000, stopMs: 90_000 });
  });

  test("aloud at 30 s, cut at 45", () => {
    expect(speakingTime("voice", 30_000)).toEqual({ targetMs: 30_000, stopMs: 45_000 });
    expect(speakingTime("text", 30_000)).toEqual({ targetMs: 180_000, stopMs: 180_000 });
  });

  test("in writing: 3 minutes", () => {
    expect(speakingTime("text")).toEqual({ targetMs: 180_000, stopMs: 180_000 });
  });
});

describe("pickTopic", () => {
  const corpus = [
    topic("a"),
    topic("b"),
    topic("c"),
    topic("plus-tard", 2),
    topic("brouillon", 1, "draft"),
  ];
  const pick = (recentTopicIds: string[], random = 0) =>
    pickTopic({ corpus, level: 1, recentTopicIds, random: () => random })?.id;

  test("draws among the validated topics of the learner's level", () => {
    const drawn = [0, 0.4, 0.99].map((r) => pick([], r));
    expect(drawn).toEqual(["topic.a", "topic.b", "topic.c"]);
  });

  test("leaves out the topics already used while others remain", () => {
    expect(pick(["topic.a"])).toBe("topic.b");
    expect(pick(["topic.b", "topic.a"], 0.99)).toBe("topic.c");
  });

  test("once all were used, takes the one used the longest ago", () => {
    // Most recent first; "a" was used twice.
    expect(pick(["topic.a", "topic.c", "topic.b", "topic.a"])).toBe("topic.b");
  });

  test("is none without a topic", () => {
    expect(pickTopic({ corpus: [], level: 1, recentTopicIds: [], random: () => 0 })).toBeNull();
  });
});

describe("capConcision (ADR 0011: the app grades the time, after Claude)", () => {
  const spoken = { answerMode: "voice", targetMs: 60_000, cutAtLimit: false } as const;

  test("keeps the grade within the time aimed at", () => {
    expect(capConcision(3, { ...spoken, durationMs: 60_000 })).toBe(3);
  });

  test("caps at 1 past the time aimed at, and at 0 when the recording was cut", () => {
    expect(capConcision(3, { ...spoken, durationMs: 60_001 })).toBe(1);
    expect(capConcision(0, { ...spoken, durationMs: 70_000 })).toBe(0);
    expect(capConcision(3, { ...spoken, durationMs: 90_000, cutAtLimit: true })).toBe(0);
  });

  test("never caps in writing", () => {
    expect(
      capConcision(3, {
        answerMode: "text",
        targetMs: 180_000,
        durationMs: 180_000,
        cutAtLimit: true,
      }),
    ).toBe(3);
  });
});

test("the PREP score is the mean of the five criteria", () => {
  expect(prepScore({ cadre: 3, clarte: 2, appuis: 2, concision: 0, enchainements: 3 })).toBe(2);
});

describe("spokenTargetMs (30 s after 5 talks whose mean score reaches 2)", () => {
  const talk = (score: number) => ({ answerMode: "voice", targetMs: 60_000, score }) as const;

  test("is 60 s until five talks were evaluated", () => {
    expect(spokenTargetMs([])).toBe(60_000);
    expect(spokenTargetMs([talk(3), talk(3), talk(3), talk(3)])).toBe(60_000);
  });

  test("moves to 30 s when the last five average 2 or more", () => {
    expect(spokenTargetMs([talk(2), talk(2), talk(2), talk(2), talk(2)])).toBe(30_000);
    expect(spokenTargetMs([talk(1), talk(3), talk(2), talk(2), talk(2)])).toBe(30_000);
    expect(spokenTargetMs([talk(1), talk(2), talk(2), talk(2), talk(2)])).toBe(60_000);
  });

  test("counts only the latest five, spoken at 60 s", () => {
    const written = { answerMode: "text", targetMs: 180_000, score: 0 } as const;
    const short = { answerMode: "voice", targetMs: 30_000, score: 0 } as const;
    const five = [talk(2), talk(2), talk(2), talk(2), talk(2)];
    expect(spokenTargetMs([written, short, ...five, talk(0)])).toBe(30_000);
    expect(spokenTargetMs([talk(0), ...five])).toBe(60_000);
  });
});

test("a talk is a valid production of its framework when Cadre is at least 2", () => {
  expect(isValidFrameworkProduction({ cadre: 2 })).toBe(true);
  expect(isValidFrameworkProduction({ cadre: 1 })).toBe(false);
});

describe("pickTopic and the test versions (ADR 0012)", () => {
  test("never offers a topic reserved for a test", () => {
    const reserved = { ...topic("reserve"), form: 1 } as CorpusEntry;
    const pick = (corpus: CorpusEntry[]) =>
      pickTopic({ corpus, level: 1, recentTopicIds: [], random: () => 0 })?.id ?? null;
    expect(pick([reserved])).toBeNull();
    expect(pick([reserved, topic("libre")])).toBe("topic.libre");
  });
});

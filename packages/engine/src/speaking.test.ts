import type { CorpusEntry } from "@talk/shared";
import { beforeAll, describe, expect, test } from "vitest";

import { type Reviews, createReviews } from "./review.ts";
import { pickTopic, presentedFramework, speakingTime } from "./speaking.ts";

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

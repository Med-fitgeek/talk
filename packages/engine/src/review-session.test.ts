import type { CorpusEntry, SessionPlan } from "@talk/shared";
import { beforeAll, describe, expect, test } from "vitest";

import { discovery, planItemReviews, planReviews, withoutSpentNotion } from "./review-session.ts";
import { type ReviewGrade, type Reviews, createReviews } from "./review.ts";

type Item = Extract<CorpusEntry, { kind: "framework" | "technique" | "word" | "figure" }>;

/** Only id and kind matter to the plan. */
const item = (id: string) => ({ id, kind: id.split(".")[0] }) as Item;

const reformuler = item("technique.reformuler");
const recadrer = item("technique.recadrer");
const elaborer = item("word.elaborer");
const etayer = item("word.etayer");
const litote = item("figure.litote");
const items = [reformuler, recadrer, elaborer, etayer, litote];

let reviews: Reviews;
beforeAll(async () => {
  reviews = await createReviews();
});

const sunday = new Date("2026-12-20T08:00:00Z");
const monday = new Date("2026-12-21T08:00:00Z");
const tuesday = new Date("2026-12-22T08:00:00Z");
const seen = (itemId: string, cardType: string, at: Date, grade: ReviewGrade = "again") =>
  reviews.recordReview(reviews.newReviewState({ itemId, cardType, now: at }), grade, at);
const wordSeen = (itemId: string, at: Date) => [
  seen(itemId, "definition-to-word", at),
  seen(itemId, "word-to-definition", at),
];
const keys = (plan: ReturnType<typeof planReviews>) =>
  plan.cards.map((c) => `${c.itemId} ${c.cardType}`);

describe("planReviews", () => {
  test("on the first day, introduces the first technique", () => {
    expect(planReviews({ items, states: [], now: monday })).toEqual({
      cards: [],
      newItemId: "technique.reformuler",
    });
  });

  test("one new notion a day, all kinds together (pedagogy.md)", () => {
    const states = [seen("technique.reformuler", "example-to-technique", monday)];
    expect(planReviews({ items, states, now: monday }).newItemId).toBeNull();
  });

  test("the new notion goes to the kind that has waited longest", () => {
    const states = [seen("technique.reformuler", "example-to-technique", monday)];
    expect(planReviews({ items, states, now: tuesday }).newItemId).toBe("word.elaborer");
    states.push(...wordSeen("word.elaborer", tuesday));
    const wednesday = new Date("2026-12-23T08:00:00Z");
    expect(planReviews({ items, states, now: wednesday }).newItemId).toBe("figure.litote");
    states.push(seen("figure.litote", "example-to-figure", wednesday));
    const thursday = new Date("2026-12-24T08:00:00Z");
    expect(planReviews({ items, states, now: thursday }).newItemId).toBe("technique.recadrer");
  });

  test("skips a kind with nothing left to introduce", () => {
    const states = wordSeen("word.elaborer", monday);
    const plan = planReviews({ items: [elaborer, etayer], states, now: tuesday });
    expect(plan.newItemId).toBe("word.etayer");
  });

  test("presents the due cards of every kind, one card per item before the second ones", () => {
    const states = [
      ...wordSeen("word.elaborer", sunday).reverse(),
      seen("technique.reformuler", "example-to-technique", monday),
    ];
    expect(keys(planReviews({ items, states, now: tuesday }))).toEqual([
      "word.elaborer definition-to-word",
      "technique.reformuler example-to-technique",
      "word.elaborer word-to-definition",
    ]);
  });

  test("offers the card never answered of an item already introduced", () => {
    const states = [seen("word.elaborer", "definition-to-word", monday, "good")];
    const plan = planReviews({ items: [elaborer], states, now: monday });
    expect(plan.cards).toEqual([
      { itemId: "word.elaborer", cardType: "word-to-definition", state: null },
    ]);
  });

  test("ignores the cards of items the catalogue no longer offers", () => {
    const states = wordSeen("word.retire", monday);
    expect(planReviews({ items: [elaborer], states, now: tuesday }).cards).toEqual([]);
  });

  test("caps the cards of the day", () => {
    const states = [...wordSeen("word.elaborer", monday), ...wordSeen("word.etayer", monday)];
    expect(planReviews({ items, states, now: tuesday, limit: 3 }).cards).toHaveLength(3);
  });

  describe("frameworks (F-30, ADR 0011)", () => {
    const cadre = item("framework.cadre");
    const all = [...items, cadre];

    test("a framework is a new notion like the others, first on a tie", () => {
      expect(planReviews({ items: all, states: [], now: monday }).newItemId).toBe(
        "framework.cadre",
      );
    });

    test("is the only new notion of its day, then the next kind takes its turn", () => {
      const states = [seen("framework.cadre", "framework-steps", monday)];
      expect(planReviews({ items: all, states, now: monday }).newItemId).toBeNull();
      expect(planReviews({ items: all, states, now: tuesday }).newItemId).toBe(
        "technique.reformuler",
      );
    });

    test("waits its turn behind a kind that has waited longer", () => {
      const states = [seen("technique.reformuler", "example-to-technique", monday)];
      expect(planReviews({ items: all, states, now: tuesday }).newItemId).toBe("framework.cadre");
    });

    test("its card of steps comes back when due", () => {
      const states = [seen("framework.cadre", "framework-steps", monday)];
      expect(keys(planReviews({ items: all, states, now: tuesday }))).toEqual([
        "framework.cadre framework-steps",
      ]);
    });
  });

  describe("precise-word card (F-40)", () => {
    const precise = { ...elaborer, vagueSentence: "Il faut [faire] un plan." } as Item;

    test("is not offered on the day the word is introduced", () => {
      const states = wordSeen("word.elaborer", monday);
      expect(planReviews({ items: [precise], states, now: monday }).cards).toEqual([]);
    });

    test("appears from the next day, before the card that shows the word", () => {
      const states = wordSeen("word.elaborer", monday);
      expect(keys(planReviews({ items: [precise], states, now: tuesday }))).toEqual([
        "word.elaborer definition-to-word",
        "word.elaborer precise-word",
        "word.elaborer word-to-definition",
      ]);
    });

    test("once answered, comes back when due", () => {
      const states = [
        ...wordSeen("word.elaborer", sunday),
        seen("word.elaborer", "precise-word", monday),
      ];
      expect(keys(planReviews({ items: [precise], states, now: tuesday }))).toContain(
        "word.elaborer precise-word",
      );
    });

    test("is not offered for a word without a vague sentence", () => {
      const states = [seen("word.elaborer", "precise-word", monday)];
      const plan = planReviews({ items: [elaborer], states, now: tuesday });
      expect(keys(plan)).not.toContain("word.elaborer precise-word");
    });
  });
});

describe("planItemReviews: the due cards of one step (T6.3c)", () => {
  const states = () => [
    ...wordSeen("word.elaborer", sunday),
    seen("technique.reformuler", "example-to-technique", sunday),
  ];

  test("keeps the cards of the step's items, and never introduces", () => {
    const plan = planItemReviews({
      items,
      states: states(),
      now: tuesday,
      limit: 10,
      itemIds: new Set(["technique.reformuler", "word.etayer"]),
    });
    expect(keys(plan)).toEqual(["technique.reformuler example-to-technique"]);
    expect(plan.newItemId).toBeNull();
  });

  test("applies the day's limit after the step is picked", () => {
    const plan = planItemReviews({
      items,
      states: states(),
      now: tuesday,
      limit: 1,
      itemIds: new Set(["word.elaborer"]),
    });
    expect(keys(plan)).toEqual(["word.elaborer definition-to-word"]);
  });
});

describe("discovery: up to three a day, on any open step (T10.1, ADR 0018)", () => {
  const of = (ids: string[], states: ReturnType<typeof seen>[] = [], now = monday) =>
    discovery({ items, states, now, itemIds: new Set(ids) });
  const taken = (itemId: string, at = monday) => seen(itemId, "example-to-technique", at);

  test("the next item of the step, whatever the daily rule would pick", () => {
    expect(of(["technique.recadrer"])).toEqual({ kind: "today", itemId: "technique.recadrer" });
    expect(of(["figure.litote"])).toEqual({ kind: "today", itemId: "figure.litote" });
  });

  test("words and figures keep their order inside a step", () => {
    const ids = ["word.etayer", "word.elaborer"];
    expect(of(ids)).toEqual({ kind: "today", itemId: "word.elaborer" });
    expect(of(ids, wordSeen("word.elaborer", monday))).toEqual({
      kind: "today",
      itemId: "word.etayer",
    });
  });

  test("a third one is offered, a fourth waits for tomorrow", () => {
    const two = [taken("technique.reformuler"), ...wordSeen("word.elaborer", monday)];
    expect(of(["figure.litote"], two)).toEqual({ kind: "today", itemId: "figure.litote" });
    const three = [...two, taken("technique.recadrer")];
    expect(of(["figure.litote"], three)).toEqual({ kind: "tomorrow" });
    expect(of(["figure.litote"], three, tuesday)).toEqual({
      kind: "today",
      itemId: "figure.litote",
    });
  });

  test("counts the day in Paris", () => {
    const lateSunday = new Date("2026-12-20T23:30:00Z"); // Monday in Paris.
    const states = ["technique.reformuler", "technique.recadrer"].map((id) =>
      taken(id, lateSunday),
    );
    states.push(...wordSeen("word.elaborer", lateSunday));
    expect(of(["figure.litote"], states)).toEqual({ kind: "tomorrow" });
  });

  test("nothing once every item of the step was presented", () => {
    expect(of(["technique.reformuler"], [taken("technique.reformuler", sunday)])).toBeNull();
  });
});

describe("the session's notion after a discovery (T10.1)", () => {
  const cardTypes = ["definition-to-word", "word-to-definition"];
  const plan: SessionPlan = {
    minutes: 10,
    steps: [
      {
        kind: "warmup",
        cards: [],
        newItem: { itemId: "word.elaborer", cardTypes },
        done: [],
      },
    ],
  };
  const notion = (of: SessionPlan) => (of.steps[0]?.kind === "warmup" ? of.steps[0].newItem : null);
  const spent = (states: ReturnType<typeof seen>[], now = monday) =>
    withoutSpentNotion(plan, { items, states, now });

  test("stays while nothing was discovered today", () => {
    expect(spent([])).toBe(plan);
    expect(spent(wordSeen("word.etayer", sunday))).toBe(plan);
  });

  test("goes once anything was discovered today, the notion itself included", () => {
    expect(notion(spent(wordSeen("word.etayer", monday)))).toBeNull();
    expect(notion(spent(wordSeen("word.elaborer", monday)))).toBeNull();
  });

  test("stays once the session has started on it", () => {
    const step = plan.steps[0] as Extract<SessionPlan["steps"][number], { kind: "warmup" }>;
    const started: SessionPlan = {
      ...plan,
      steps: [{ ...step, done: [{ itemId: "word.elaborer", cardType: "definition-to-word" }] }],
    };
    const states = wordSeen("word.elaborer", monday);
    expect(withoutSpentNotion(started, { items, states, now: monday })).toBe(started);
  });
});

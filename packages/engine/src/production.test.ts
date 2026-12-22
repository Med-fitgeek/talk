import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { nameCardType, pickProduction, productionRegisters } from "./production.ts";
import { type ReviewState, createReviews, recordProduction } from "./review.ts";
import { DEFINITION_TO_WORD, WORD_TO_DEFINITION } from "./word-review.ts";

const reviews = await createReviews();

const word = (id: string, register = "courant") =>
  ({ id: `word.${id}`, kind: "word", form: id, register }) as unknown as Extract<
    CorpusEntry,
    { kind: "word" }
  >;
const figure = (id: string) =>
  ({ id: `figure.${id}`, kind: "figure" }) as unknown as Extract<CorpusEntry, { kind: "figure" }>;

const day = (n: number) => new Date(`2026-12-${String(n).padStart(2, "0")}T10:00:00Z`);

/** A card answered on the given day. */
function answered(
  itemId: string,
  on: Date,
  {
    cardType = DEFINITION_TO_WORD,
    grade = "good",
  }: { cardType?: string; grade?: "good" | "again" } = {},
): ReviewState {
  return reviews.recordReview(reviews.newReviewState({ itemId, cardType, now: on }), grade, on);
}

const pick = (
  items: Parameters<typeof pickProduction>[0]["items"],
  states: ReviewState[],
  exclude: string[] = [],
  now = day(20),
) => pickProduction({ items, states, now, exclude })?.item.id ?? null;

describe("name card", () => {
  test("is where the productions of an item are recorded", () => {
    expect(nameCardType("word")).toBe("definition-to-word");
    expect(nameCardType("figure")).toBe("example-to-figure");
  });
});

describe("registers asked for", () => {
  test("any of the three for a current word, and for a figure", () => {
    expect(productionRegisters(word("a"))).toEqual(["courant", "soutenu", "professionnel"]);
    expect(productionRegisters(figure("litote"))).toEqual(["courant", "soutenu", "professionnel"]);
  });

  test("never one that clashes with the word", () => {
    expect(productionRegisters(word("a", "soutenu"))).toEqual(["soutenu", "professionnel"]);
    expect(productionRegisters(word("a", "professionnel"))).toEqual(["courant", "professionnel"]);
    expect(productionRegisters(word("a", "familier"))).toEqual(["courant"]);
  });
});

describe("item offered for free production", () => {
  test("only an item already presented", () => {
    expect(pick([word("a")], [])).toBeNull();
    // Created but never answered.
    const untouched = reviews.newReviewState({
      itemId: "word.a",
      cardType: DEFINITION_TO_WORD,
      now: day(1),
    });
    expect(pick([word("a")], [untouched])).toBeNull();
    expect(pick([word("a")], [answered("word.a", day(1))])).toBe("word.a");
  });

  test("returns the name card, where the production will be recorded", () => {
    const state = answered("word.a", day(1));
    const sibling = answered("word.a", day(1), { cardType: WORD_TO_DEFINITION });
    expect(
      pickProduction({ items: [word("a")], states: [sibling, state], now: day(20) })?.state,
    ).toBe(state);
  });

  test("not an acquired item", () => {
    let state = answered("word.a", day(1));
    state = recordProduction(state, { valid: true, at: day(2) });
    state = recordProduction(state, { valid: true, at: day(3) });
    expect(state.status).toBe("acquired");
    expect(pick([word("a")], [state])).toBeNull();
  });

  test("not an item already produced validly today: it could not count", () => {
    const state = recordProduction(answered("word.a", day(1)), { valid: true, at: day(20) });
    expect(pick([word("a")], [state])).toBeNull();
    expect(pick([word("a")], [state], [], day(21))).toBe("word.a");
  });

  test("recently failed first, whether in review or in production, latest first", () => {
    const items = [word("a"), word("b"), word("c")];
    const a = answered("word.a", day(1));
    const b = answered("word.b", day(2), { grade: "again" });
    const c = recordProduction(answered("word.c", day(2)), { valid: false, at: day(5) });
    expect(pick(items, [a, b, c])).toBe("word.c");
    expect(pick(items, [a, b])).toBe("word.b");
  });

  test("a failure of the other card counts too", () => {
    const items = [word("a"), word("b")];
    const states = [
      answered("word.a", day(1)),
      answered("word.b", day(2)),
      answered("word.b", day(3), { cardType: WORD_TO_DEFINITION, grade: "again" }),
    ];
    expect(pick(items, states)).toBe("word.b");
  });

  test("a failure is forgotten once the card succeeds again", () => {
    const items = [word("a"), word("b")];
    const failed = answered("word.b", day(2), { grade: "again" });
    const recovered = reviews.recordReview(failed, "good", day(3));
    expect(pick(items, [answered("word.a", day(1)), recovered])).toBe("word.a");
  });

  test("then never produced, then the oldest production", () => {
    const items = [word("a"), word("b"), word("c")];
    const a = recordProduction(answered("word.a", day(1)), { valid: true, at: day(9) });
    const b = recordProduction(answered("word.b", day(2)), { valid: true, at: day(4) });
    const c = answered("word.c", day(3));
    expect(pick(items, [a, b, c])).toBe("word.c");
    expect(pick(items, [a, b])).toBe("word.b");
  });

  test("leaves aside what was just done, unless nothing else is left", () => {
    const items = [word("a"), word("b")];
    const states = [answered("word.a", day(1)), answered("word.b", day(2))];
    expect(pick(items, states, ["word.a"])).toBe("word.b");
    expect(pick(items, states, ["word.a", "word.b"])).toBe("word.a");
  });

  test("ignores techniques", () => {
    const technique = { id: "technique.x", kind: "technique" } as unknown as CorpusEntry;
    const state = answered("technique.x", day(1), { cardType: "example-to-technique" });
    expect(
      pickProduction({ items: [technique as never], states: [state], now: day(20) }),
    ).toBeNull();
  });
});

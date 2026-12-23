import { beforeAll, describe, expect, test } from "vitest";

import {
  type Reviews,
  createReviews,
  reviewLogEntry,
  dueReviews,
  isValidProduction,
  isValidTechniqueProduction,
  recordProduction,
} from "./review.ts";

let reviews: Reviews;
beforeAll(async () => {
  reviews = await createReviews();
});
const newReviewState: Reviews["newReviewState"] = (input) => reviews.newReviewState(input);
const recordReview: Reviews["recordReview"] = (...args) => reviews.recordReview(...args);

const day1 = new Date("2026-12-21T08:00:00Z");

describe("newReviewState", () => {
  test("a card never reviewed is new and due now", () => {
    const state = newReviewState({
      itemId: "word.esquiver",
      cardType: "definition-to-word",
      now: day1,
    });
    expect(state).toMatchObject({
      itemId: "word.esquiver",
      cardType: "definition-to-word",
      status: "new",
      validProductions: [],
    });
    expect(state.fsrs.dueAt).toEqual(day1);
  });
});

const minutes = (date: Date, n: number) => new Date(date.getTime() + n * 60_000);
const fresh = () =>
  newReviewState({ itemId: "word.esquiver", cardType: "definition-to-word", now: day1 });

describe("recordReview", () => {
  test("a failed or hard first review puts the card in learning, due again soon", () => {
    const failed = recordReview(fresh(), "again", day1);
    expect(failed.status).toBe("learning");
    expect(failed.fsrs.reps).toBe(1);
    expect(failed.fsrs.dueAt.getTime()).toBeLessThanOrEqual(minutes(day1, 10).getTime());
    const hard = recordReview(fresh(), "hard", day1);
    expect(hard.status).toBe("learning");
    expect(hard.fsrs.dueAt.getTime()).toBeLessThan(minutes(day1, 24 * 60).getTime());
  });

  test("a success on the day the card is first shown leaves the item in learning", () => {
    // ADR 0010: a success right after discovery does not prove retention, even though FSRS-7
    // already moved the card to its review phase and schedules it days later.
    for (const grade of ["good", "easy"] as const) {
      const state = recordReview(fresh(), grade, day1);
      expect(state.status).toBe("learning");
      expect(state.fsrs.dueAt.getTime()).toBeGreaterThan(minutes(day1, 24 * 60).getTime());
    }
    const twice = recordReview(recordReview(fresh(), "good", day1), "good", minutes(day1, 600));
    expect(twice.status).toBe("learning");
  });

  test("a success on a later day makes the item recognized", () => {
    const shown = recordReview(fresh(), "good", day1);
    expect(recordReview(shown, "good", shown.fsrs.dueAt).status).toBe("recognized");
    expect(recordReview(shown, "hard", shown.fsrs.dueAt).status).toBe("recognized");
  });

  test("the later day is a calendar day in Europe/Paris", () => {
    const lateEvening = new Date("2026-12-21T22:30:00Z"); // 23:30 in Paris
    const afterMidnight = new Date("2026-12-21T23:30:00Z"); // 00:30 the next day
    const shown = recordReview(
      newReviewState({ itemId: "word.a", cardType: "definition-to-word", now: lateEvening }),
      "good",
      lateEvening,
    );
    expect(recordReview(shown, "good", afterMidnight).status).toBe("recognized");
  });

  test("does not change the state it is given", () => {
    const before = fresh();
    recordReview(before, "good", day1);
    expect(before.status).toBe("new");
    expect(before.fsrs.reps).toBe(0);
  });

  test("after a failure, a success on a later day once the card is back in review recognizes it", () => {
    let state = recordReview(fresh(), "again", day1);
    while (state.fsrs.dueAt.getTime() < minutes(day1, 24 * 60).getTime()) {
      state = recordReview(state, "good", state.fsrs.dueAt);
      expect(state.status).toBe("learning");
    }
    state = recordReview(state, "good", state.fsrs.dueAt);
    expect(state.status).toBe("recognized");
  });

  test("a failed review sends a recognized item back to learning", () => {
    const shown = recordReview(fresh(), "good", day1);
    const recognized = recordReview(shown, "good", shown.fsrs.dueAt);
    const lapsed = recordReview(recognized, "again", recognized.fsrs.dueAt);
    expect(lapsed.status).toBe("learning");
    expect(lapsed.fsrs.lapses).toBe(1);
  });
});

// specs/docs/rubrics/production.md, "Règle d'acquisition".
describe("isValidProduction", () => {
  test("valid when Exactitude and Naturel are both at least 2", () => {
    expect(isValidProduction({ exactitude: 2, naturel: 2, registre: 0 })).toBe(true);
    expect(isValidProduction({ exactitude: 3, naturel: 1, registre: 3 })).toBe(false);
    expect(isValidProduction({ exactitude: 1, naturel: 3, registre: 3 })).toBe(false);
  });
});

// ADR 0010, rule 3: a technique counts as produced in a drill where it is imposed.
describe("isValidTechniqueProduction", () => {
  test("valid when Technique and Pertinence are both at least 2", () => {
    expect(isValidTechniqueProduction({ technique: 2, pertinence: 2 })).toBe(true);
    expect(isValidTechniqueProduction({ technique: 3, pertinence: 1 })).toBe(false);
    expect(isValidTechniqueProduction({ technique: 1, pertinence: 3 })).toBe(false);
  });

  test("no Technique score (no imposed technique) is not a production of it", () => {
    expect(isValidTechniqueProduction({ pertinence: 3 })).toBe(false);
  });
});

describe("recordProduction", () => {
  test("one valid production is not enough to acquire the item", () => {
    const state = recordProduction(fresh(), { valid: true, at: day1 });
    expect(state.validProductions).toEqual([day1]);
    expect(state.status).toBe("new");
  });

  test("two valid productions on different days make the item acquired", () => {
    const once = recordProduction(fresh(), { valid: true, at: day1 });
    const nextDay = new Date("2026-12-22T19:00:00Z");
    expect(recordProduction(once, { valid: true, at: nextDay }).status).toBe("acquired");
  });

  test("two valid productions on the same day do not", () => {
    const once = recordProduction(fresh(), { valid: true, at: day1 });
    expect(recordProduction(once, { valid: true, at: minutes(day1, 120) }).status).toBe("new");
  });

  test("days are counted in Europe/Paris time", () => {
    // 23:30 and 00:30 in Paris: one hour apart, but two days.
    const lateEvening = new Date("2026-12-21T22:30:00Z");
    const afterMidnight = new Date("2026-12-21T23:30:00Z");
    const once = recordProduction(fresh(), { valid: true, at: lateEvening });
    expect(recordProduction(once, { valid: true, at: afterMidnight }).status).toBe("acquired");
  });

  test("an invalid production only marks the card as recently failed", () => {
    const before = recordProduction(fresh(), { valid: true, at: day1 });
    const at = new Date("2026-12-23T10:00:00Z");
    const after = recordProduction(before, { valid: false, at });
    expect(after).toEqual({ ...before, lastFailedAt: at });
    expect(recordReview(after, "good", at).lastFailedAt).toBeNull();
  });

  test("an acquired item stays acquired after a failed review, which still reschedules it", () => {
    const learning = recordReview(fresh(), "good", day1);
    const once = recordProduction(learning, { valid: true, at: day1 });
    const acquired = recordProduction(once, { valid: true, at: new Date("2026-12-22T10:00:00Z") });
    const reviewed = recordReview(acquired, "again", acquired.fsrs.dueAt);
    expect(reviewed.status).toBe("acquired");
    expect(reviewed.fsrs.reps).toBe(2);
  });
});

describe("an acquired item (ADR 0010, rule 2)", () => {
  test("never loses the status, while its card keeps being scheduled and listed when due", () => {
    const shown = recordReview(fresh(), "good", day1);
    const once = recordProduction(shown, { valid: true, at: day1 });
    const acquired = recordProduction(once, { valid: true, at: new Date("2026-12-22T10:00:00Z") });
    expect(acquired.status).toBe("acquired");

    expect(dueReviews([acquired], acquired.fsrs.dueAt)).toEqual([acquired]);
    const failed = recordReview(acquired, "again", acquired.fsrs.dueAt);
    expect(failed.status).toBe("acquired");
    expect(failed.fsrs.lapses).toBe(1);
    expect(failed.fsrs.dueAt.getTime()).toBeLessThan(
      minutes(acquired.fsrs.dueAt, 24 * 60).getTime(),
    );
    const passed = recordReview(failed, "good", failed.fsrs.dueAt);
    expect(passed.status).toBe("acquired");
  });
});

describe("dueReviews", () => {
  const card = (itemId: string, reviewedAt: Date) =>
    recordReview(
      newReviewState({ itemId, cardType: "definition-to-word", now: reviewedAt }),
      // A failed review: due again a minute later.
      "again",
      reviewedAt,
    );

  test("lists the started cards due by now, most overdue first", () => {
    const early = card("word.a", day1);
    const later = card("word.b", minutes(day1, 5));
    const notYet = card("word.c", minutes(day1, 60));
    const now = minutes(day1, 30);
    expect(dueReviews([later, notYet, early], now).map((s) => s.itemId)).toEqual([
      "word.a",
      "word.b",
    ]);
  });

  test("leaves out new cards: introducing a notion is the session's choice (T4.1)", () => {
    const never = newReviewState({ itemId: "word.new", cardType: "definition-to-word", now: day1 });
    expect(dueReviews([never], minutes(day1, 30))).toEqual([]);
  });

  test("caps the list so reviews do not take the whole session", () => {
    const states = ["word.a", "word.b", "word.c"].map((id, i) => card(id, minutes(day1, i)));
    expect(dueReviews(states, minutes(day1, 60), { limit: 2 }).map((s) => s.itemId)).toEqual([
      "word.a",
      "word.b",
    ]);
  });
});

describe("reviewLogEntry (ReviewLog)", () => {
  test("logs the answer, and whether the card was shown for the first time", async () => {
    const reviews = await createReviews();
    const at = new Date("2026-12-21T08:00:00Z");
    const fresh = reviews.newReviewState({
      itemId: "word.a",
      cardType: "definition-to-word",
      now: at,
    });
    expect(reviewLogEntry(fresh, "again", at)).toEqual({
      itemId: "word.a",
      cardType: "definition-to-word",
      reviewedAt: at,
      success: false,
      firstPresentation: true,
    });
    const shown = reviews.recordReview(fresh, "again", at);
    expect(reviewLogEntry(shown, "good", at)).toMatchObject({
      success: true,
      firstPresentation: false,
    });
  });
});

import type { CorpusEntry } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { beforeAll } from "vitest";

import { type Reviews, createReviews } from "./review.ts";
import { gradeTechniqueChoice, planTechniqueReviews, techniqueCard } from "./technique-review.ts";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;

let nextOrder = 1;
function technique(slug: string, level = 1): Technique {
  return {
    id: `technique.${slug}`,
    kind: "technique",
    module: "repartie",
    level,
    version: 1,
    status: "validated",
    validatedBy: "user",
    validatedAt: "2026-12-17",
    order: nextOrder++,
    sources: [],
    name: slug,
    principle: `Principe de ${slug}`,
    whenToUse: ["Quand"],
    whenToAvoid: ["Jamais"],
    examples: [
      {
        register: "pro-assertif",
        theirLine: `${slug} 1`,
        answer: `Réponse ${slug} 1`,
        comment: "C",
      },
      {
        register: "pro-assertif",
        theirLine: `${slug} 2`,
        answer: `Réponse ${slug} 2`,
        comment: "C",
      },
    ],
    body: "",
  };
}

const reformuler = technique("reformuler");
const catalogue = [reformuler, technique("recadrer"), technique("silence")];

describe("techniqueCard (F-22: recognise the technique used in an example)", () => {
  test("shows one of the technique's examples, drawn at random", () => {
    expect(
      techniqueCard({ technique: reformuler, catalogue, random: () => 0.9 }).example.theirLine,
    ).toBe("reformuler 2");
  });

  test("offers every technique of the catalogue as a choice, in a random order", () => {
    const card = techniqueCard({ technique: reformuler, catalogue, random: () => 0.1 });
    expect([...card.choices].sort()).toEqual(catalogue.map((t) => t.id).sort());
    const other = techniqueCard({ technique: reformuler, catalogue, random: () => 0.7 });
    expect(other.choices).not.toEqual(card.choices);
  });
});

describe("gradeTechniqueChoice", () => {
  test("the right technique is a success, any other a failure", () => {
    const card = techniqueCard({ technique: reformuler, catalogue, random: () => 0 });
    expect(gradeTechniqueChoice(card, "technique.reformuler")).toBe("good");
    expect(gradeTechniqueChoice(card, "technique.recadrer")).toBe("again");
  });
});

describe("planTechniqueReviews", () => {
  let reviews: Reviews;
  beforeAll(async () => {
    reviews = await createReviews();
  });
  const monday = new Date("2026-12-21T08:00:00Z");
  const tuesday = new Date("2026-12-22T08:00:00Z");
  const seen = (t: Technique, at: Date, grade: "again" | "good" = "again") =>
    reviews.recordReview(
      reviews.newReviewState({ itemId: t.id, cardType: "example-to-technique", now: at }),
      grade,
      at,
    );

  test("on the first day, offers the first technique of the catalogue as the new one", () => {
    expect(planTechniqueReviews({ catalogue, states: [], now: monday })).toEqual({
      due: [],
      newTechniqueId: "technique.reformuler",
    });
  });

  test("at most one new technique a day (pedagogy.md: one new notion per session)", () => {
    const plan = planTechniqueReviews({
      catalogue,
      states: [seen(reformuler, monday)],
      now: monday,
    });
    expect(plan.newTechniqueId).toBeNull();
  });

  test("the next day, the due cards come with the next new technique", () => {
    const states = [seen(reformuler, monday)];
    const plan = planTechniqueReviews({ catalogue, states, now: tuesday });
    expect(plan.due.map((s) => s.itemId)).toEqual(["technique.reformuler"]);
    expect(plan.newTechniqueId).toBe("technique.recadrer");
  });

  test("nothing new once every technique has started", () => {
    const states = catalogue.map((t) => seen(t, monday));
    expect(planTechniqueReviews({ catalogue, states, now: tuesday }).newTechniqueId).toBeNull();
  });

  test("caps the due cards", () => {
    const states = catalogue.map((t) => seen(t, monday));
    expect(planTechniqueReviews({ catalogue, states, now: tuesday, limit: 2 }).due).toHaveLength(2);
  });
});

import { type ReviewState, type Reviews, createReviews } from "@talk/engine";
import type { CorpusEntry } from "@talk/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, test, vi } from "vitest";

import { ReviewsScreen } from "./ReviewsScreen.tsx";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;

function technique(slug: string, name: string): Technique {
  return {
    id: `technique.${slug}`,
    kind: "technique",
    order: 1,
    module: "repartie",
    level: 1,
    version: 1,
    status: "validated",
    validatedBy: "user",
    validatedAt: "2026-12-17",
    sources: [],
    name,
    principle: `Principe de ${name}.`,
    whenToUse: [`Quand utiliser ${name}.`],
    whenToAvoid: [`Quand éviter ${name}.`],
    examples: [
      {
        register: "pro-assertif",
        theirLine: `Réplique pour ${name}`,
        answer: `Réponse avec ${name}`,
        comment: "C",
      },
      {
        register: "pro-assertif",
        theirLine: `Autre réplique pour ${name}`,
        answer: `Autre réponse avec ${name}`,
        comment: "C",
      },
    ],
    body: "",
  };
}

const reformuler = technique("reformuler", "Reformuler");
const recadrer = technique("recadrer", "Recadrer");
const catalogue = [reformuler, recadrer];
const monday = new Date("2026-12-21T08:00:00Z");
const tuesday = new Date("2026-12-22T09:00:00Z");

let reviews: Reviews;
beforeAll(async () => {
  reviews = await createReviews();
});

function renderReviews(states: ReviewState[], now: Date) {
  const onSave = vi.fn((_state: ReviewState) => Promise.resolve());
  render(
    <ReviewsScreen
      catalogue={catalogue}
      states={states}
      reviews={reviews}
      onSave={onSave}
      now={() => now}
      random={() => 0}
    />,
  );
  return { onSave };
}

function chooseTechnique(name: string) {
  const group = screen.getByRole("group", { name: /Quelle technique/ });
  fireEvent.click(within(group).getByRole("button", { name }));
}

describe("first day", () => {
  test("introduces one new technique with its card, then quizzes an example of it", () => {
    const { onSave } = renderReviews([], monday);
    expect(screen.getByText("Aucune révision due.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));

    expect(screen.getByText("Nouvelle technique")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Reformuler" })).toBeInTheDocument();
    expect(screen.getByText("Principe de Reformuler.")).toBeInTheDocument();
    expect(screen.getByText("Quand éviter Reformuler.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Passer à la carte" }));

    // F-22: recognise the technique used in an example; every technique is a choice.
    expect(screen.getByText(/Réponse avec Reformuler/)).toBeInTheDocument();
    chooseTechnique("Reformuler");
    expect(screen.getByRole("status")).toHaveTextContent("Juste.");
    const saved = onSave.mock.calls[0]?.[0];
    expect(saved).toMatchObject({ itemId: "technique.reformuler", status: "learning" });
    expect(saved?.fsrs.reps).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    expect(screen.getByText("Révisions terminées pour aujourd'hui.")).toBeInTheDocument();
  });
});

describe("a later day", () => {
  function shownMonday(t: Technique) {
    return reviews.recordReview(
      reviews.newReviewState({ itemId: t.id, cardType: "example-to-technique", now: monday }),
      "again",
      monday,
    );
  }

  test("presents the due cards first, then the next new technique", () => {
    renderReviews([shownMonday(reformuler)], tuesday);
    expect(screen.getByText("1 révision due.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    expect(screen.getByText(/Réponse avec Reformuler/)).toBeInTheDocument();
    chooseTechnique("Reformuler");
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    expect(screen.getByRole("heading", { name: "Recadrer" })).toBeInTheDocument();
  });

  test("a wrong choice is a failed review that names the right technique", () => {
    const { onSave } = renderReviews([shownMonday(reformuler), shownMonday(recadrer)], tuesday);
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    chooseTechnique("Recadrer");
    expect(screen.getByRole("status")).toHaveTextContent("Non : c'était « Reformuler ».");
    expect(onSave.mock.calls[0]?.[0].fsrs.lapses).toBe(0);
    expect(onSave.mock.calls[0]?.[0].status).toBe("learning");
  });

  test("a right answer on a later day makes the technique recognized (ADR 0010)", () => {
    const shown = reviews.recordReview(
      reviews.newReviewState({
        itemId: reformuler.id,
        cardType: "example-to-technique",
        now: monday,
      }),
      "good",
      monday,
    );
    const dueDay = shown.fsrs.dueAt;
    const { onSave } = renderReviews([shown, shownMonday(recadrer)], dueDay);
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    // Most overdue first: Recadrer (failed Monday) comes before Reformuler.
    chooseTechnique("Recadrer");
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    chooseTechnique("Reformuler");
    expect(onSave.mock.calls[1]?.[0]).toMatchObject({
      itemId: "technique.reformuler",
      status: "recognized",
    });
  });

  test("with nothing due and every technique started, says there is nothing to review", () => {
    const shown = catalogue.map((t) =>
      reviews.recordReview(
        reviews.newReviewState({ itemId: t.id, cardType: "example-to-technique", now: monday }),
        "good",
        monday,
      ),
    );
    renderReviews(shown, tuesday);
    expect(screen.getByText("Rien à réviser aujourd'hui. Reviens demain.")).toBeInTheDocument();
  });
});

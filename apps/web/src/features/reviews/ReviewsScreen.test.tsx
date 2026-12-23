import {
  type ReviewItem,
  type ReviewState,
  type Reviews,
  createReviews,
  recordProduction,
} from "@talk/engine";
import type { CorpusEntry, ReviewLogData } from "@talk/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, test, vi } from "vitest";

import { framework } from "../catalogue/framework-fixture.ts";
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

function renderReviews(states: ReviewState[], now: Date, items: ReviewItem[] = catalogue) {
  const onSave = vi.fn((_state: ReviewState, _answer: ReviewLogData) => Promise.resolve());
  render(
    <ReviewsScreen
      items={items}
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
    // T4.1a: each answer is a line of the review log.
    expect(onSave.mock.calls[0]?.[1]).toEqual({
      itemId: "technique.reformuler",
      cardType: "example-to-technique",
      reviewedAt: monday,
      success: true,
      firstPresentation: true,
    });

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
    expect(onSave.mock.calls[0]?.[1]).toMatchObject({ success: false, firstPresentation: false });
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

/** Placeholder items: no figure is validated yet. */
const elaborer: ReviewItem = {
  id: "word.elaborer",
  kind: "word",
  module: "vocabulaire",
  level: 1,
  version: 1,
  status: "validated",
  validatedBy: "agent",
  validatedAt: "2026-12-21",
  sources: [],
  form: "élaborer",
  partOfSpeech: "verbe transitif",
  definition: "Construire avec soin un plan.",
  register: "courant",
  theme: "verbes précis",
  nuances: [{ other: "faire", difference: "Faire ne dit rien de la méthode." }],
  examples: ["On élabore le plan.", "Il élabore une offre."],
  commonMistakes: [],
  body: "",
};

function figure(slug: string, name: string): ReviewItem {
  return {
    id: `figure.${slug}`,
    kind: "figure",
    module: "figures",
    level: 1,
    version: 1,
    status: "validated",
    validatedBy: "agent",
    validatedAt: "2026-12-21",
    sources: [],
    name,
    family: "insistance",
    definition: `Définition de ${name}.`,
    effect: `Effet de ${name}.`,
    oralUse: `Usage de ${name}.`,
    classicExamples: [`Exemple factice de ${name}`, "Autre"],
    conversationExamples: ["Encore", "Toujours"],
    confusions: [],
    overlaps: [],
    body: "",
  };
}

const startedOn = (itemId: string, cardType: string) =>
  reviews.recordReview(reviews.newReviewState({ itemId, cardType, now: monday }), "again", monday);

const click = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

function typeAnswer(label: string, value: string) {
  fireEvent.change(screen.getByRole("textbox", { name: label }), { target: { value } });
}

describe("word cards (T2.4a, F-40)", () => {
  test("a new word is shown, then asked both ways", () => {
    const { onSave } = renderReviews([], monday, [elaborer]);
    click("Commencer");
    expect(screen.getByText("Nouveau mot")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "élaborer" })).toBeInTheDocument();
    click("Passer aux cartes");

    expect(screen.getByText("Construire avec soin un plan.")).toBeInTheDocument();
    expect(screen.queryByText("élaborer")).not.toBeInTheDocument();
    expect(screen.getByText("verbe transitif, commence par « é »")).toBeInTheDocument();
    typeAnswer("Ton mot", " Elaborer ");
    click("Valider");
    expect(screen.getByRole("status")).toHaveTextContent("Juste.");
    click("Suivant");

    expect(screen.getByRole("heading", { name: "élaborer" })).toBeInTheDocument();
    expect(screen.queryByText("Construire avec soin un plan.")).not.toBeInTheDocument();
    // Production before correction: nothing to reveal without an answer.
    expect(screen.getByRole("button", { name: "Voir la définition" })).toBeDisabled();
    typeAnswer("Ton explication", "Préparer en détail");
    click("Voir la définition");
    expect(screen.getByText("Construire avec soin un plan.")).toBeInTheDocument();
    click("Réussi");

    expect(screen.getByText("Révisions terminées pour aujourd'hui.")).toBeInTheDocument();
    expect(onSave.mock.calls.map(([s]) => [s.cardType, s.status, s.fsrs.reps])).toEqual([
      ["definition-to-word", "learning", 1],
      ["word-to-definition", "learning", 1],
    ]);
  });

  test("a wrong word shows the expected form; a self-rated failure is recorded", () => {
    const { onSave } = renderReviews(
      [startedOn(elaborer.id, "definition-to-word"), startedOn(elaborer.id, "word-to-definition")],
      tuesday,
      [elaborer],
    );
    expect(screen.getByText("2 révisions dues.")).toBeInTheDocument();
    click("Commencer");
    typeAnswer("Ton mot", "concevoir");
    click("Valider");
    expect(screen.getByRole("status")).toHaveTextContent("Non : c'était « élaborer ».");
    click("Suivant");
    typeAnswer("Ton explication", "?");
    click("Voir la définition");
    click("Raté");
    expect(onSave.mock.calls.map(([s]) => s.status)).toEqual(["learning", "learning"]);
    expect(onSave.mock.calls[1]?.[0].fsrs.reps).toBe(2);
  });
});

describe("precise-word card (T2.4c, F-40)", () => {
  const precise: ReviewItem = { ...elaborer, vagueSentence: "Il faut [faire] un plan." };

  test("asks for the word that replaces the vague one, graded on the device", () => {
    const cards = ["definition-to-word", "word-to-definition"].map((type) =>
      startedOn(elaborer.id, type),
    );
    const { onSave } = renderReviews(cards, tuesday, [precise]);
    click("Commencer");
    typeAnswer("Ton mot", "élaborer");
    click("Valider");
    click("Suivant");

    expect(screen.getByText("Il faut [faire] un plan.")).toBeInTheDocument();
    expect(
      screen.getByText("Remplace le mot entre crochets par un mot plus précis."),
    ).toBeVisible();
    expect(screen.getByText("verbe transitif, commence par « é »")).toBeInTheDocument();
    expect(screen.queryByText("Construire avec soin un plan.")).not.toBeInTheDocument();
    typeAnswer("Ton mot", "ELABORER");
    click("Valider");
    expect(screen.getByRole("status")).toHaveTextContent("Juste.");
    expect(onSave.mock.calls[1]?.[0]).toMatchObject({
      cardType: "precise-word",
      status: "learning",
    });
  });
});

describe("figure cards (T2.4a, F-40)", () => {
  const litote = figure("litote", "Litote");
  const hyperbole = figure("hyperbole", "Hyperbole");

  test("names the figure of an example, then explains a figure", () => {
    const { onSave } = renderReviews(
      [startedOn(litote.id, "example-to-figure"), startedOn(litote.id, "figure-to-definition")],
      tuesday,
      [litote, hyperbole],
    );
    click("Commencer");
    expect(screen.getByText("Exemple factice de Litote")).toBeInTheDocument();
    const group = screen.getByRole("group", { name: /Quelle figure/ });
    fireEvent.click(within(group).getByRole("button", { name: "Hyperbole" }));
    expect(screen.getByRole("status")).toHaveTextContent("Non : c'était « Litote ».");
    click("Suivant");

    expect(screen.getByRole("heading", { name: "Litote" })).toBeInTheDocument();
    typeAnswer("Ton explication", "Dire moins pour suggérer plus");
    click("Voir la définition");
    expect(screen.getByText("Définition de Litote.")).toBeInTheDocument();
    expect(screen.getByText(/Effet de Litote/)).toBeInTheDocument();
    click("Réussi");

    // The next new figure follows the due cards.
    expect(screen.getByText("Nouvelle figure")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hyperbole" })).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledTimes(2);
  });
});

describe("a production recorded while the review session is open", () => {
  test("is kept when the card is graded afterwards", () => {
    const shown = reviews.recordReview(
      reviews.newReviewState({
        itemId: reformuler.id,
        cardType: "example-to-technique",
        now: monday,
      }),
      "again",
      monday,
    );
    const onSave = vi.fn((_state: ReviewState, _answer: ReviewLogData) => Promise.resolve());
    const screenFor = (states: ReviewState[]) => (
      <ReviewsScreen
        items={catalogue}
        states={states}
        reviews={reviews}
        onSave={onSave}
        now={() => tuesday}
        random={() => 0}
      />
    );
    const { rerender } = render(screenFor([shown]));
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    rerender(screenFor([recordProduction(shown, { valid: true, at: tuesday })]));
    chooseTechnique("Reformuler");
    expect(onSave.mock.calls[0]?.[0].validProductions).toEqual([tuesday]);
  });
});

describe("framework (F-30, ADR 0011)", () => {
  function typeSteps(answers: string[]) {
    answers.forEach((answer, i) => {
      const field = screen.getByRole("textbox", { name: `Étape ${String(i + 1)}` });
      fireEvent.change(field, { target: { value: answer } });
    });
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));
  }

  test("is introduced with its sheet, then asks for its steps before showing them", () => {
    const { onSave } = renderReviews([], monday, [framework, reformuler]);
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    expect(screen.getByText("Nouveau cadre")).toBeInTheDocument();
    expect(screen.getByText("Dire d'où l'on part.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Passer à la carte" }));

    expect(screen.queryByText(/Départ/)).not.toBeInTheDocument();
    typeSteps([" depart", "DETOUR", "arrivee"]);
    expect(screen.getByRole("status")).toHaveTextContent("Juste.");
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({
      itemId: "framework.trois-temps",
      cardType: "framework-steps",
      status: "learning",
    });
  });

  test("a wrong order is a failed review that shows the steps", () => {
    const shown = reviews.recordReview(
      reviews.newReviewState({ itemId: framework.id, cardType: "framework-steps", now: monday }),
      "good",
      monday,
    );
    const { onSave } = renderReviews([shown], shown.fsrs.dueAt, [framework]);
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    typeSteps(["Détour", "Départ", "Arrivée"]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Non : les étapes sont Départ, Détour, Arrivée.",
    );
    expect(onSave.mock.calls[0]?.[0].lastFailedAt).not.toBeNull();
  });
});

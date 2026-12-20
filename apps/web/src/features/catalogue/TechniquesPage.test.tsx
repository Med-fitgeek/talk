import { type ReviewState, type Reviews, createReviews } from "@talk/engine";
import type { CorpusEntry } from "@talk/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, expect, test } from "vitest";

import { TechniquesPage } from "./TechniquesPage.tsx";

type Technique = Extract<CorpusEntry, { kind: "technique" }>;

function technique(slug: string, name: string, level: number, order: number): Technique {
  return {
    id: `technique.${slug}`,
    kind: "technique",
    module: "repartie",
    level,
    version: 1,
    status: "validated",
    validatedBy: "user",
    validatedAt: "2026-12-17",
    order,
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
        comment: `Pourquoi ${name} marche.`,
      },
    ],
    body: "\nPremier paragraphe avec `repartie-v1`.\n\nSecond paragraphe.\n",
  };
}

const catalogue = [
  technique("reformuler", "Reformuler", 1, 1),
  technique("silence-assume", "Silence assumé", 1, 2),
  technique("recadrer", "Recadrer", 2, 1),
];

let reviews: Reviews;
beforeAll(async () => {
  reviews = await createReviews();
});

function stateOf(itemId: string, status: ReviewState["status"]): ReviewState {
  const at = new Date("2026-12-21T08:00:00Z");
  return {
    ...reviews.newReviewState({ itemId, cardType: "example-to-technique", now: at }),
    status,
  };
}

test("lists the unlocked techniques by level, with each one's status", () => {
  render(
    <TechniquesPage
      catalogue={catalogue}
      states={[
        stateOf("technique.reformuler", "recognized"),
        stateOf("technique.recadrer", "acquired"),
      ]}
    />,
  );
  const level1 = screen.getByRole("region", { name: "Niveau 1" });
  const rows = within(level1).getAllByRole("button");
  expect(rows.map((row) => row.textContent)).toEqual([
    "ReformulerReconnue",
    "Silence assuméNouvelle",
  ]);
  expect(
    within(screen.getByRole("region", { name: "Niveau 2" })).getByRole("button"),
  ).toHaveTextContent("RecadrerAcquise");
});

test("opens a technique's full card, then goes back to the list", () => {
  render(
    <TechniquesPage catalogue={catalogue} states={[stateOf("technique.reformuler", "learning")]} />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Reformuler/ }));

  const card = screen.getByRole("article", { name: "Reformuler" });
  expect(within(card).getByText("En apprentissage")).toBeInTheDocument();
  expect(within(card).getByText("Principe de Reformuler.")).toBeInTheDocument();
  expect(within(card).getByText("Quand utiliser Reformuler.")).toBeInTheDocument();
  expect(within(card).getByText("Quand éviter Reformuler.")).toBeInTheDocument();
  expect(within(card).getByText("« Réponse avec Reformuler »")).toBeInTheDocument();
  expect(within(card).getByText("Pourquoi Reformuler marche.")).toBeInTheDocument();
  expect(within(card).getByText("Premier paragraphe avec repartie-v1.")).toBeInTheDocument();
  expect(within(card).getByText("Second paragraphe.")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Retour aux techniques" }));
  expect(screen.getByRole("region", { name: "Niveau 1" })).toBeInTheDocument();
});

test("says so when nothing is unlocked", () => {
  render(<TechniquesPage catalogue={[]} states={[]} />);
  expect(screen.getByText("Aucune technique débloquée pour l'instant.")).toBeInTheDocument();
});

import { type ReviewState, type Reviews, createReviews } from "@talk/engine";
import type { CorpusEntry } from "@talk/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, expect, test } from "vitest";

import { TechniquesPage } from "./TechniquesPage.tsx";
import { framework } from "./framework-fixture.ts";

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
      frameworks={[]}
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
    <TechniquesPage
      catalogue={catalogue}
      frameworks={[]}
      states={[stateOf("technique.reformuler", "learning")]}
    />,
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
  render(<TechniquesPage catalogue={[]} frameworks={[]} states={[]} />);
  expect(screen.getByText("Aucune technique débloquée pour l'instant.")).toBeInTheDocument();
});

test("lists the unlocked frameworks in their own section, with each one's status (F-30)", () => {
  render(
    <TechniquesPage
      catalogue={catalogue}
      frameworks={[framework]}
      states={[
        {
          ...stateOf("framework.trois-temps", "recognized"),
          cardType: "framework-steps",
        },
      ]}
    />,
  );
  const section = screen.getByRole("region", { name: "Cadres" });
  expect(within(section).getByRole("button")).toHaveTextContent("Trois tempsReconnu");
});

test("opens a framework's sheet: steps, annotated example and counter-example", () => {
  render(<TechniquesPage catalogue={catalogue} frameworks={[framework]} states={[]} />);
  fireEvent.click(screen.getByRole("button", { name: /Trois temps/ }));

  const sheet = screen.getByRole("article", { name: "Trois temps" });
  expect(within(sheet).getByText("Nouveau")).toBeInTheDocument();
  expect(within(sheet).getByText("Dire d'où l'on part.")).toBeInTheDocument();
  expect(within(sheet).getByText("Raconter un trajet.")).toBeInTheDocument();
  expect(within(sheet).getByText("20 à 40 s")).toBeInTheDocument();
  // The example follows the order of the steps, each part under its step.
  const example = within(sheet).getByRole("list", { name: /Comment s'est passée la route/ });
  expect(
    within(example)
      .getAllByRole("listitem")
      .map((li) => li.textContent),
  ).toEqual(["Départ : Partis tôt.", "Détour : Passés par le col.", "Arrivée : On est là."]);
  expect(within(sheet).getByText(/Alors, la route/)).toBeInTheDocument();
  expect(within(sheet).getByText("Une note sur Trois temps.")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Retour" }));
  expect(screen.getByRole("region", { name: "Cadres" })).toBeInTheDocument();
});

test("says so when no framework is unlocked", () => {
  render(<TechniquesPage catalogue={catalogue} frameworks={[]} states={[]} />);
  expect(screen.getByText("Aucun cadre débloqué pour l'instant.")).toBeInTheDocument();
});

import {
  isTechniqueAvailable,
  type ReviewState,
  type Reviews,
  createReviews,
  unlockedTechniqueIds,
} from "@talk/engine";
import type { Attempt, CorpusEntry, Profile, NotionPathData } from "@talk/shared";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";

import { framework } from "../catalogue/framework-fixture.ts";
import { reviewCatalogue } from "../reviews/review-states.ts";
import { PathScreen } from "./PathScreen.tsx";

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
  const at = new Date("2026-01-05T08:00:00Z");
  const fresh = reviews.newReviewState({ itemId, cardType: "example-to-technique", now: at });
  return {
    ...fresh,
    // Reviewed once, and not due again for long.
    fsrs: { ...fresh.fsrs, reps: 1, dueAt: new Date("2030-01-01T00:00:00Z") },
    status,
    firstReviewedAt: at,
  };
}

const express = { ...technique("express", "PREP express", 2, 2), requires: framework.id };

const word: Extract<CorpusEntry, { kind: "word" }> = {
  id: "word.jalon",
  kind: "word",
  module: "vocabulaire",
  level: 1,
  version: 1,
  status: "validated",
  validatedBy: "user",
  validatedAt: "2026-12-17",
  sources: [],
  form: "jalon",
  theme: "projet",
  partOfSpeech: "nom",
  register: "professionnel",
  definition: "Une étape repérée.",
  nuances: [],
  examples: ["Un jalon."],
  commonMistakes: [],
  body: "",
};

function renderPaths({
  corpus = [...catalogue, express, framework, word],
  states = [],
  level = 1,
  vocabulaire = 1,
  notionPaths = [],
}: {
  notionPaths?: NotionPathData[];
  corpus?: CorpusEntry[];
  states?: ReviewState[];
  level?: number;
  vocabulaire?: number;
} = {}) {
  const levels = { repartie: level, structuration: 1, vocabulaire, figures: 1, aisance: 1 };
  const unlocked = unlockedTechniqueIds(corpus, states);
  const profile = { levels, defaultAnswerMode: "text", opponentVoice: false } as Profile;
  render(
    <PathScreen
      corpus={corpus}
      notebook={[]}
      onNotebookAdd={vi.fn()}
      onNotebookDelete={vi.fn()}
      notionPaths={notionPaths}
      onNotionProgress={vi.fn()}
      items={reviewCatalogue(corpus, levels, unlocked)}
      profile={profile}
      states={states}
      unlocked={unlocked}
      reviews={reviews}
      log={[]}
      store={{
        addAttempt: vi.fn(),
        updateAttempt: vi.fn(),
        listAttempts: () => Promise.resolve<Attempt[]>([]),
      }}
      onCardAnswer={vi.fn()}
      onProduction={vi.fn()}
      onTechniqueProduction={vi.fn()}
      onAnswerModeChange={vi.fn()}
    />,
  );
}

/** A sentence of the page, also when its level number is set apart as a Roman numeral. */
const sentence = (text: string) => (_: string, element: Element | null) =>
  element?.tagName === "P" && element.textContent === text;

// The tab opens on the last category consulted.
beforeEach(() => {
  localStorage.clear();
});

const open = (name: RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
};
const steps = (level: string) =>
  within(screen.getByRole("list", { name: level }))
    .getAllByRole("button")
    .map((row) => row.querySelector(".path-body")?.textContent);

const level = (n: number) => {
  open(new RegExp(`^Niveau ${String(n)}`));
};
const toLevels = () => {
  open(/^Revenir aux niveaux$/);
};

test("the first visit opens on repartie, on its levels alone", () => {
  renderPaths({ states: [stateOf("technique.reformuler", "acquired")] });
  expect(screen.getByRole("button", { name: "Repartie" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("heading", { name: "Avoir la réplique" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Niveau 1/ })).toHaveTextContent(
    "Fondations1 sur 2 techniques acquises",
  );
  expect(screen.queryByRole("button", { name: /Reformuler/ })).not.toBeInTheDocument();

  open(/^Vocabulaire$/);
  expect(screen.getByRole("button", { name: /^Niveau 1/ })).toHaveTextContent("0 sur 1 mot acquis");
});

test("the tab comes back to the last category consulted", () => {
  renderPaths();
  open(/^Structuration$/);
  cleanup();
  renderPaths();
  expect(screen.getByRole("heading", { name: "Parler clair" })).toBeInTheDocument();
});

test("review all is on each page, with the cards due", () => {
  const state = stateOf("technique.reformuler", "learning");
  const due = { ...state, fsrs: { ...state.fsrs, reps: 1, dueAt: new Date("2026-01-01") } };
  renderPaths({ states: [due] });
  for (const category of [/^Repartie$/, /^Vocabulaire$/]) {
    open(category);
    expect(screen.getByRole("button", { name: /Réviser tout/ })).toHaveTextContent("1 carte due");
  }
});

test("a closed level stays shut and says what opens it", async () => {
  renderPaths();
  expect(screen.getByRole("button", { name: /^Niveau 2/ })).toBeDisabled();
  expect(await screen.findByText(sentence("Pour ouvrir le niveau 2"))).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Niveau 5/ })).toHaveTextContent(
    "S'ouvre après le niveau 2.",
  );
  for (const name of ["Défi mélangé", "Joute", "Carnet"]) {
    expect(screen.getByRole("button", { name })).toBeEnabled();
  }
});

test("opening a level lists its steps, and leads back to the levels", () => {
  renderPaths({ states: [stateOf("technique.reformuler", "recognized")] });
  level(1);
  expect(steps("Niveau 1")).toEqual(["ReformulerEn cours", "Silence assuméÀ découvrir"]);
  expect(screen.queryByRole("navigation", { name: "Catégories" })).not.toBeInTheDocument();
  toLevels();
  expect(screen.getByRole("navigation", { name: "Catégories" })).toBeInTheDocument();
});

test("a step that waits for its framework says so", () => {
  renderPaths({ level: 2 });
  level(2);
  expect(steps("Niveau 2")).toEqual([
    "RecadrerÀ découvrir",
    "PREP expressVerrouilléeS'ouvre quand le cadre Trois temps est reconnu.",
  ]);
  open(/PREP express/);
  const panel = screen.getByRole("dialog", { name: "PREP express" });
  expect(panel).not.toHaveTextContent("Principe de PREP express.");
  expect(within(panel).getAllByRole("button")).toHaveLength(1);
  open(/^Fermer$/);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("a technique step opens its sheet and its exercises, then leads back", () => {
  renderPaths({ states: [stateOf("technique.reformuler", "learning")] });
  open(/^Repartie$/);
  level(1);
  open(/Reformuler/);

  const sheet = screen.getByRole("article", { name: "Reformuler" });
  expect(within(sheet).getByText("En cours", { selector: ".badge" })).toBeInTheDocument();
  expect(within(sheet).getByText("Principe de Reformuler.")).toBeInTheDocument();
  expect(within(sheet).getByText("Quand utiliser Reformuler.")).toBeInTheDocument();
  expect(within(sheet).getByText("Quand éviter Reformuler.")).toBeInTheDocument();
  expect(within(sheet).getByText("« Réponse avec Reformuler »")).toBeInTheDocument();
  expect(within(sheet).getByText("Pourquoi Reformuler marche.")).toBeInTheDocument();
  expect(within(sheet).getByText("Second paragraphe.")).toBeInTheDocument();

  // Learning: the drill waits for the card to be right once.
  expect(within(sheet).getByRole("button", { name: "Défi avec cette technique" })).toBeDisabled();
  expect(sheet).toHaveTextContent("Rien à réviser ici pour l'instant.");
  open(/^Fermer$/);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("a framework step opens its sheet; the later levels are announced (F-30)", () => {
  renderPaths();
  open(/^Structuration$/);
  expect(screen.getByRole("region", { name: "Niveaux 2 à 6" })).toHaveTextContent("À venir.");
  level(1);
  open(/^Trois temps/);

  const sheet = screen.getByRole("article", { name: "Trois temps" });
  expect(within(sheet).getByText("Nouveau")).toBeInTheDocument();
  expect(within(sheet).getByText("Dire d'où l'on part.")).toBeInTheDocument();
  const example = within(sheet).getByRole("list", { name: /Comment s'est passée la route/ });
  expect(
    within(example)
      .getAllByRole("listitem")
      .map((li) => li.textContent),
  ).toEqual(["Départ : Partis tôt.", "Détour : Passés par le col.", "Arrivée : On est là."]);
  expect(within(sheet).getByText("Une note sur Trois temps.")).toBeInTheDocument();
  // Not discovered yet: nothing to train, but today's notion can be discovered.
  expect(within(sheet).getByRole("button", { name: "Prise de parole" })).toBeDisabled();
  expect(within(sheet).getByRole("button", { name: "Découvrir" })).toBeEnabled();
});

test("a level of words shows what was seen and acquired, and each word's status", () => {
  renderPaths({
    states: [{ ...stateOf("word.jalon", "learning"), cardType: "definition-to-word" }],
  });
  open(/^Vocabulaire$/);
  // ADR 0020: a level is named by its theme, and its words are on the page.
  expect(screen.getByRole("heading", { level: 2, name: "Le mot juste" })).toBeInTheDocument();
  level(1);
  open(/S'entraîner sur ce niveau/);
  const sheet = screen.getByRole("article", { name: "Le mot juste" });
  expect(sheet).toHaveTextContent("1 vu sur 1, 0 acquis");
  expect(within(sheet).getByRole("listitem")).toHaveTextContent("jalon En cours");
  expect(within(sheet).getByRole("button", { name: "Production libre" })).toBeEnabled();
});

test("the next closed level says what opens it, past an empty one", () => {
  const later = { ...word, id: "word.tard", level: 4 };
  renderPaths({ corpus: [word, { ...word, id: "word.puis", level: 2 }, later], vocabulaire: 2 });
  open(/^Vocabulaire$/);
  expect(screen.getByRole("button", { name: /^Niveau 4/ })).toHaveTextContent(
    "S'ouvre quand tout le niveau 2 a été présenté.",
  );
});

const dueState = (itemId: string, cardType = "example-to-technique") => {
  const state = stateOf(itemId, "recognized");
  return { ...state, cardType, fsrs: { ...state.fsrs, reps: 1, dueAt: new Date("2026-01-01") } };
};

test("a step's cards are its own due ones (T6.3c)", () => {
  renderPaths({
    states: [dueState("technique.reformuler"), dueState("technique.silence-assume")],
    notionPaths: [{ itemId: "technique.reformuler", done: 5 }],
  });
  open(/^Repartie$/);
  level(1);
  open(/Reformuler/);
  expect(screen.getByRole("button", { name: "Défi avec cette technique" })).toBeEnabled();
  open(/^Carte de la technique \(1 due\)$/);
  open(/^Commencer$/);
  expect(screen.getByText(/Réponse avec Reformuler/)).toBeInTheDocument();
  expect(screen.queryByText(/Réponse avec Silence assumé/)).not.toBeInTheDocument();
});

test("the day's notion is discovered from its step, without a detour (T6.3c)", () => {
  renderPaths();
  open(/^Structuration$/);
  level(1);
  open(/^Trois temps/);
  open(/^Découvrir$/);
  expect(screen.getByRole("heading", { name: "Découvrir" })).toBeInTheDocument();
  expect(screen.getByText("Nouveau cadre")).toBeInTheDocument();
});

test("any step to discover offers it, not only the day's pick (T10.1)", () => {
  renderPaths();
  open(/^Repartie$/);
  level(1);
  open(/Silence assumé/);
  expect(screen.getByRole("button", { name: "Découvrir" })).toBeEnabled();
});

test("a fourth discovery of the day waits for tomorrow (T10.1)", () => {
  const today = (itemId: string, cardType = "example-to-technique") => ({
    ...stateOf(itemId, "learning"),
    cardType,
    firstReviewedAt: new Date(),
  });
  renderPaths({
    states: [
      today("technique.reformuler"),
      today("technique.silence-assume"),
      today(word.id, "definition-to-word"),
    ],
  });
  open(/^Structuration$/);
  level(1);
  open(/^Trois temps/);
  expect(screen.getByRole("article")).toHaveTextContent(
    "Tu as fait tes 3 découvertes du jour. Tu pourras en faire d'autres demain.",
  );
  expect(screen.queryByRole("button", { name: "Découvrir" })).not.toBeInTheDocument();
});

test("every unlocked technique has an open step", () => {
  renderPaths({ level: 2 });
  open(/^Repartie$/);
  const unlocked = catalogue.filter((entry) => isTechniqueAvailable(entry, 2, new Set()));
  for (const { name, level: at } of unlocked) {
    level(at);
    expect(screen.getByRole("button", { name: new RegExp(name) })).not.toHaveTextContent(
      "Verrouillée",
    );
    toLevels();
  }
});

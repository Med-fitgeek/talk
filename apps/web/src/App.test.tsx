import type { CorpusEntry } from "@talk/shared";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";

import { App } from "./App.tsx";
import { framework } from "./features/catalogue/framework-fixture.ts";
import { DexieStore, TalkDatabase } from "./storage/dexie-store.ts";

vi.mock("virtual:pwa-register/react", () => ({
  useRegisterSW: () => ({
    needRefresh: [false, vi.fn()],
    offlineReady: [true, vi.fn()],
    updateServiceWorker: vi.fn(),
  }),
}));

// The corpus as shipped, without its frameworks: they come first among the new notions once
// validated, and these tests must not depend on that. A test adds an invented one when it needs it.
const corpus = vi.hoisted(() => [] as CorpusEntry[]);
vi.mock("virtual:corpus", async (importOriginal) => {
  const real = await importOriginal<{ default: CorpusEntry[] }>();
  corpus.push(...real.default.filter((entry) => entry.kind !== "framework"));
  return { default: corpus };
});

test("shows the offline-ready status, without a header (ADR 0015)", () => {
  render(<App />);
  expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  expect(screen.getByText(/prête à fonctionner hors-ligne/)).toBeInTheDocument();
});

describe("privacy notice (F-05)", () => {
  let db: TalkDatabase;
  let counter = 0;
  beforeEach(() => {
    db = new TalkDatabase(`app-test-${String(counter++)}`);
    localStorage.clear();
  });
  afterEach(async () => {
    db.close();
    await db.delete();
  });

  /** The paths, then the buttons that lead to a page or an exercise. */
  async function openPath(...names: (string | RegExp)[]) {
    fireEvent.click(await screen.findByRole("button", { name: "Parcours" }));
    await screen.findByRole("navigation", { name: "Catégories" });
    for (const name of names) fireEvent.click(screen.getByRole("button", { name }));
  }
  const reviewAll = () => openPath(/^Réviser tout/);
  /** A card introduces only a technique without a lesson (ADR 0019); levels 2 and 3 have none yet. */
  function withoutTechniqueLessons() {
    const all = [...corpus];
    const kept = all.filter((e) => e.kind !== "lesson" || !e.target.startsWith("technique."));
    corpus.splice(0, corpus.length, ...kept);
    onTestFinished(() => {
      corpus.splice(0, corpus.length, ...all);
    });
  }
  const mixedDrill = () => openPath(/^Repartie/, "Défi mélangé");

  test("on first use, only the notice shows until it is acknowledged", async () => {
    const store = new DexieStore(db);
    render(<App store={store} />);

    expect(await screen.findByRole("heading", { name: "Avant de commencer" })).toBeInTheDocument();
    expect(screen.getByText(/Cloudflare/)).toBeInTheDocument();
    expect(screen.getByText(/Anthropic/)).toBeInTheDocument();
    expect(screen.getByText(/ni le nom réel/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Défi éclair" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "J'ai compris" }));
    expect(await screen.findByRole("heading", { name: /^Ta séance du jour/ })).toBeInTheDocument();
    expect((await store.getProfile()).privacyAcknowledgedAt).toBeInstanceOf(Date);
  });

  test("once acknowledged, it does not come back on the next launch", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    expect(await screen.findByRole("heading", { name: /^Ta séance du jour/ })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Avant de commencer" })).not.toBeInTheDocument();
  });

  test("today's reviews introduce a technique, and the review is kept on the device (T2.2)", async () => {
    withoutTechniqueLessons();
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    await reviewAll();
    expect(screen.getByRole("heading", { name: "Révisions du jour" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    expect(screen.getByText("Nouvelle technique")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Passer à la carte" }));
    const group = screen.getByRole("group", { name: /Quelle technique/ });
    const [first] = within(group).getAllByRole("button");
    if (first) fireEvent.click(first);

    await waitFor(async () => {
      expect(await store.listReviewStates()).toHaveLength(1);
    });
  });

  test("the repartie path lists the corpus techniques in roadmap order (T6.3b)", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    await openPath(/^Repartie/, /^Niveau 1/);
    const level1 = screen.getByRole("list", { name: "Niveau 1" });
    const names = within(level1)
      .getAllByRole("button")
      .map((row) => row.querySelector(".path-name")?.textContent);
    expect(names).toEqual([
      "Reformuler",
      "Demander une précision",
      "Retourner la question",
      "Concéder puis contrer",
      "Silence assumé",
    ]);
  });

  test("a drill in progress survives a look at another view", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    await mixedDrill();
    fireEvent.click(screen.getByRole("button", { name: "Réglages" }));
    expect(screen.getByRole("heading", { name: "Défi éclair", hidden: true })).not.toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Parcours" }));
    expect(screen.getByRole("heading", { name: "Défi éclair" })).toBeVisible();
    // A second tap changes nothing (ADR 0015).
    fireEvent.click(screen.getByRole("button", { name: "Parcours" }));
    expect(screen.getByRole("heading", { name: "Défi éclair" })).toBeVisible();
  });

  test("a framework is introduced first, and listed with its status (F-30)", async () => {
    corpus.push(framework);
    try {
      const store = new DexieStore(db);
      await store.updateProfile({ privacyAcknowledgedAt: new Date() });
      render(<App store={store} />);

      await reviewAll();
      fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
      expect(screen.getByText("Nouveau cadre")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Passer à la carte" }));
      fireEvent.click(screen.getByRole("button", { name: "Valider" }));
      await waitFor(async () => {
        expect(await store.listReviewStates()).toHaveLength(1);
      });

      fireEvent.click(screen.getByRole("button", { name: "Retour : Repartie" }));
      await openPath(/^Structuration/, /^Niveau 1/, /^Trois temps/);
      expect(screen.getByRole("article", { name: "Trois temps" })).toHaveTextContent(
        "En apprentissage",
      );
    } finally {
      corpus.pop();
    }
  });

  test("ten cards a day on the paths too, after a reload (T4.1b)", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    // Each card was first answered on the 1st, then again today.
    const introduced = new Date("2026-12-01T08:00:00Z");
    for (const [i, reviewedAt] of Array.from({ length: 10 }, (_, i) => [
      [i, introduced] as const,
      [i, new Date()] as const,
    ]).flat()) {
      await store.recordCardReview(
        {
          itemId: `word.x${String(i)}`,
          cardType: "definition-to-word",
          fsrs: { dueAt: new Date(), reps: 1, lapses: 0, state: 2 },
          status: "learning",
          firstReviewedAt: introduced,
          validProductions: [],
          lastFailedAt: null,
        },
        {
          itemId: `word.x${String(i)}`,
          cardType: "definition-to-word",
          reviewedAt,
          success: true,
          firstPresentation: false,
        },
      );
    }
    await store.saveReviewState({
      itemId: "technique.reformuler",
      cardType: "example-to-technique",
      fsrs: { dueAt: new Date("2026-12-01T08:00:00Z"), reps: 1, lapses: 0, state: 2 },
      status: "learning",
      firstReviewedAt: new Date("2026-12-01T08:00:00Z"),
      validProductions: [],
      lastFailedAt: null,
    });
    render(<App store={store} />);

    await reviewAll();
    expect(screen.getByText("Aucune révision due.")).toBeInTheDocument();
  });

  test("the duration of the session is set in the settings (F-50)", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    fireEvent.click(await screen.findByRole("button", { name: "Réglages" }));
    fireEvent.click(screen.getByRole("radio", { name: "15 minutes" }));
    await waitFor(async () => {
      expect((await store.getProfile()).sessionMinutes).toBe(15);
    });
    expect(screen.getByRole("heading", { name: "Test du micro" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Rappel quotidien" })).toBeInTheDocument();
    expect(screen.getByText(/écran d'accueil depuis le menu/)).toBeInTheDocument();
  });

  test("a step trains on itself once discovered (T6.3c)", async () => {
    withoutTechniqueLessons();
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);

    await openPath(/^Repartie/, /^Niveau 1/, /Silence assumé/);
    expect(screen.getByRole("button", { name: "Défi à technique imposée" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Découvrir" }));
    fireEvent.click(screen.getByRole("button", { name: "Passer à la carte" }));
    const choices = screen.getByRole("group", { name: /Quelle technique/ });
    fireEvent.click(within(choices).getByRole("button", { name: "Silence assumé" }));
    fireEvent.click(await screen.findByRole("button", { name: "Suivant" }));
    expect(screen.getByText("Découverte faite.")).toBeInTheDocument();

    // In progress; the drill waits for a success on a later day (ADR 0010).
    fireEvent.click(screen.getByRole("button", { name: "Retour : Silence assumé" }));
    // The answer is being saved.
    await waitFor(() => {
      expect(screen.getByRole("article", { name: "Silence assumé" })).toHaveTextContent("En cours");
    });
    expect(screen.getByRole("button", { name: "Défi à technique imposée" })).toBeDisabled();
  });

  test("a recognized technique's step drills that technique (T6.3c)", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    await store.saveReviewState({
      itemId: "technique.reformuler",
      cardType: "example-to-technique",
      fsrs: { dueAt: new Date("2027-06-01"), reps: 3, lapses: 0, state: 2 },
      status: "recognized",
      firstReviewedAt: new Date("2026-12-01T08:00:00Z"),
      validProductions: [],
      lastFailedAt: null,
    });
    await store.saveNotionPath({ itemId: "technique.reformuler", done: 5 });
    render(<App store={store} />);

    await openPath(/^Repartie/, /^Niveau 1/, /Reformuler/, "Défi à technique imposée");
    expect(screen.getByRole("heading", { name: "Défi éclair" })).toBeInTheDocument();
    expect(screen.getByText(/appliquer « Reformuler »/)).toBeInTheDocument();
  });

  test("the home view shows the streak, from cards and exercises (F-53)", async () => {
    withoutTechniqueLessons();
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    render(<App store={store} />);
    expect(await screen.findByText(/^Aucun jour d'affilée/)).toBeInTheDocument();

    await reviewAll();
    fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
    fireEvent.click(screen.getByRole("button", { name: "Passer à la carte" }));
    const [choice] = within(screen.getByRole("group", { name: /Quelle technique/ })).getAllByRole(
      "button",
    );
    if (choice) fireEvent.click(choice);
    await waitFor(async () => {
      expect(await store.listReviewLogs()).toHaveLength(1);
    });
    fireEvent.click(screen.getByRole("button", { name: "Accueil" }));
    expect(await screen.findByText("1 jour d'affilée.")).toBeInTheDocument();
  });

  test("a vocabulary level opens once its words were presented, and stays open (F-43)", async () => {
    const store = new DexieStore(db);
    await store.updateProfile({ privacyAcknowledgedAt: new Date() });
    for (const word of corpus.filter((entry) => entry.kind === "word" && entry.level === 1)) {
      await store.saveReviewState({
        itemId: word.id,
        cardType: "definition-to-word",
        fsrs: { dueAt: new Date("2027-06-01"), reps: 1, lapses: 0, state: 2 },
        status: "learning",
        firstReviewedAt: new Date("2026-12-01T08:00:00Z"),
        validProductions: [],
        lastFailedAt: null,
      });
    }
    render(<App store={store} />);

    await waitFor(async () => {
      expect((await store.getProfile()).levels).toMatchObject({ vocabulaire: 2, figures: 1 });
    });
  });
});

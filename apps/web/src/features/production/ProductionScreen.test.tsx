import { type ReviewItem, type ReviewState, createReviews, recordProduction } from "@talk/engine";
import type { EvaluateDone, EvaluateRequest, NewAttempt } from "@talk/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, test, vi } from "vitest";

import type { ApiClient } from "../../api/client.ts";
import { ProductionScreen } from "./ProductionScreen.tsx";

const capital = {
  id: "word.capital",
  kind: "word",
  form: "capital",
  partOfSpeech: "adjectif",
  definition: "Se dit de ce qui a une importance de premier ordre.",
  register: "courant",
  nuances: [],
  examples: ["Un.", "Deux."],
  commonMistakes: [],
} as unknown as ReviewItem;

const monday = new Date("2026-12-21T08:00:00Z");
const tuesday = new Date("2026-12-22T09:00:00Z");

let seen: ReviewState;
beforeAll(async () => {
  const reviews = await createReviews();
  seen = reviews.recordReview(
    reviews.newReviewState({ itemId: capital.id, cardType: "definition-to-word", now: monday }),
    "good",
    monday,
  );
});

const done = (naturel: number): EvaluateDone => ({
  evaluation: {
    rubricVersion: "production-v1",
    criteria: {
      exactitude: { score: 2, justification: "Sens juste." },
      naturel: { score: naturel, justification: "Naturel jugé." },
      registre: { score: 2, justification: "Cohérent." },
    },
    correction: null,
    betterExample: "Un détail capital manque.",
    privacyFlag: false,
  },
  promptVersion: "production-evaluate@2",
  rubricVersion: "production-v1",
  model: "claude-sonnet-5-5",
});

function renderScreen(states: ReviewState[], result = done(2)) {
  const onProduction = vi.fn();
  const evaluate = vi.fn((_request: EvaluateRequest) => Promise.resolve(result));
  const addAttempt = vi.fn((attempt: NewAttempt) =>
    Promise.resolve({ ...attempt, id: "a" } as never),
  );
  const updateAttempt = vi.fn(() => Promise.resolve({} as never));
  render(
    <ProductionScreen
      items={[capital]}
      states={states}
      store={{ addAttempt, updateAttempt }}
      onProduction={onProduction}
      client={{ evaluate, transcribe: vi.fn<ApiClient["transcribe"]>() }}
      random={() => 0.5}
      now={() => tuesday}
    />,
  );
  return { onProduction, evaluate, addAttempt, updateAttempt };
}

function produce(sentence: string) {
  fireEvent.click(screen.getByRole("button", { name: "Produire une phrase" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Ta phrase" }), {
    target: { value: sentence },
  });
  fireEvent.click(screen.getByRole("button", { name: "Faire évaluer" }));
}

describe("free production", () => {
  test("says so when no item has been presented yet", () => {
    renderScreen([]);
    expect(screen.getByText(/Rien à produire/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  test("names the word and register, then shows the rubric and counts a valid use", async () => {
    const { onProduction, evaluate, addAttempt } = renderScreen([seen]);
    // The word is not shown before the exercise starts.
    expect(screen.queryByText(/capital/)).not.toBeInTheDocument();
    produce("Ce point est capital pour la suite.");
    expect(
      screen.getByText(
        "Objectif : employer « capital » dans une phrase naturelle, en registre soutenu.",
      ),
    ).toBeInTheDocument();
    // Production before correction (pedagogy.md): the learner may rate it first.
    expect(screen.queryByText("Naturel jugé.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));

    expect(await screen.findByText("Naturel jugé.")).toBeInTheDocument();
    expect(screen.getByText("Un détail capital manque.")).toBeInTheDocument();
    expect(screen.getByText(/Emploi validé\./)).toBeInTheDocument();
    expect(onProduction).toHaveBeenCalledWith(
      "word.capital",
      "definition-to-word",
      true,
      expect.any(Date),
    );
    expect(evaluate.mock.calls[0]?.[0]).toMatchObject({
      exerciseType: "production",
      register: "soutenu",
      item: { id: "word.capital" },
    });
    expect(addAttempt.mock.calls[0]?.[0]).toMatchObject({
      exerciseType: "production",
      itemIds: ["word.capital"],
      answerMode: "text",
    });
  });

  test("the evaluation can be marked unfair, and nothing else changes (F-62)", async () => {
    const { updateAttempt, onProduction } = renderScreen([seen]);
    produce("Ce point est capital pour la suite.");
    fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));
    fireEvent.click(await screen.findByRole("button", { name: "Injuste" }));
    await vi.waitFor(() => {
      expect(updateAttempt).toHaveBeenCalledWith("a", { disputed: true });
    });
    expect(onProduction).toHaveBeenCalledTimes(1);
  });

  test("an artificial sentence does not count", async () => {
    const { onProduction } = renderScreen([seen], done(1));
    produce("Capital est un mot.");
    fireEvent.click(screen.getByRole("button", { name: "Voir mon retour" }));
    expect(await screen.findByText(/Emploi non validé/)).toBeInTheDocument();
    expect(onProduction).toHaveBeenCalledWith(
      "word.capital",
      "definition-to-word",
      false,
      expect.any(Date),
    );
  });

  test("an acquired item is not offered again", () => {
    let acquired = recordProduction(seen, { valid: true, at: monday });
    acquired = recordProduction(acquired, { valid: true, at: tuesday });
    renderScreen([acquired]);
    expect(screen.getByText(/Rien à produire/)).toBeInTheDocument();
  });
});

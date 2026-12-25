import { type ReviewState, type Reviews, createReviews } from "@talk/engine";
import type { CorpusEntry, Profile, ReviewLogData } from "@talk/shared";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { DexieStore, TalkDatabase } from "../../storage/dexie-store.ts";
import { reviewCatalogue, toStoredState, upsertState } from "../reviews/review-states.ts";
import { SessionScreen } from "./SessionScreen.tsx";

const base = {
  version: 1,
  status: "validated" as const,
  validatedBy: "user" as const,
  validatedAt: "2026-12-17",
  sources: [] as string[],
  level: 1,
  body: "",
};

const technique: CorpusEntry = {
  ...base,
  id: "technique.reformuler",
  kind: "technique",
  module: "repartie",
  order: 1,
  name: "Reformuler",
  principle: "Redire.",
  whenToUse: ["Toujours."],
  whenToAvoid: ["Jamais."],
  examples: [
    { register: "pro-assertif", theirLine: "A", answer: "B", comment: "C" },
    { register: "pro-assertif", theirLine: "D", answer: "E", comment: "F" },
  ],
};
const scenario: CorpusEntry = {
  ...base,
  id: "scenario.pique",
  kind: "scenario",
  module: "repartie",
  register: "pro-assertif",
  setting: "travail",
  context: "En réunion.",
  theirLine: "Encore en retard ?",
  suggestedTechniques: ["technique.reformuler"],
};
const corpus = [technique, scenario];
const persona: CorpusEntry = {
  ...base,
  id: "persona.client",
  kind: "persona",
  module: "repartie",
  register: "pro-assertif",
  setting: "travail",
  name: "Le client",
  role: "Client fictif.",
  hiddenGoal: "Une remise.",
  style: "Froid.",
  aggressiveness: 2,
  openingLines: ["C'est cher.", "Trop cher."],
};

const client = {
  transcribe: () => Promise.reject(new Error("no audio here")),
  evaluate: () => Promise.reject(new Error("no evaluation here")),
  joute: () => Promise.reject(new Error("no joute here")),
};

let reviews: Reviews;
beforeAll(async () => {
  reviews = await createReviews();
});

let db: TalkDatabase;
let store: DexieStore;
let profile: Profile;
let counter = 0;
beforeEach(async () => {
  db = new TalkDatabase(`session-test-${String(counter++)}`);
  store = new DexieStore(db);
  profile = await store.updateProfile({ defaultAnswerMode: "text" });
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  db.close();
  await db.delete();
});

/** The screen with the state the app keeps for it. */
function Harness({
  entries = corpus,
  api = client,
  known = [],
  onNotionProgress,
}: {
  onNotionProgress?: (itemId: string, done: number) => void;
  /** Cards already stored when the screen opens. */
  known?: ReviewState[];
  entries?: CorpusEntry[];
  api?: typeof client | NonNullable<Parameters<typeof SessionScreen>[0]["client"]>;
}) {
  const [states, setStates] = useState<ReviewState[]>(known);
  const [log, setLog] = useState<ReviewLogData[]>([]);
  return (
    <SessionScreen
      corpus={entries}
      items={reviewCatalogue(entries, profile.levels, new Set())}
      profile={profile}
      states={states}
      unlocked={new Set()}
      reviews={reviews}
      log={log}
      store={store}
      client={api}
      {...(onNotionProgress ? { onNotionProgress } : {})}
      onCardAnswer={async (state, answer) => {
        await store.recordCardReview(toStoredState(state), answer);
        setStates((current) => upsertState(current, state));
        setLog((current) => [...current, answer]);
      }}
      onProduction={vi.fn()}
      onTechniqueProduction={vi.fn()}
      onAnswerModeChange={vi.fn()}
      onOpenPath={vi.fn()}
      random={() => 0}
    />
  );
}

const click = async (name: string) => {
  fireEvent.click(await screen.findByRole("button", { name }));
};

async function warmUp() {
  await click("Commencer");
  await click("Passer à la carte");
  const group = screen.getByRole("group", { name: /Quelle technique/ });
  const [choice] = within(group).getAllByRole("button");
  if (choice) fireEvent.click(choice);
  await click("Suivant");
  await click("Continuer");
}

async function drill(number: number) {
  expect(await screen.findByText(`Repartie : ${String(number)} sur 4`)).toBeInTheDocument();
  await click("Lancer le défi");
  fireEvent.change(screen.getByRole("textbox", { name: "Ta réponse" }), {
    target: { value: `Réponse ${String(number)}` },
  });
  await click("Valider");
  await click("Voir mon retour");
  // The attempt is counted once stored.
  await waitFor(async () => {
    const [session] = await store.listSessions();
    expect(session?.attemptIds).toHaveLength(number);
  });
  await click("Continuer");
}

describe("daily session (F-50)", () => {
  test("goes from the warm-up to the closing, and keeps what was done", async () => {
    render(<Harness />);
    await click("Commencer la séance");
    await warmUp();
    for (const number of [1, 2, 3, 4]) await drill(number);

    expect(await screen.findByRole("heading", { name: "Séance terminée" })).toBeInTheDocument();
    expect(screen.getByText("1 carte révisée")).toBeInTheDocument();
    expect(screen.getByText("4 défis éclairs")).toBeInTheDocument();
    const [session] = await store.listSessions();
    expect(session?.endedAt).toBeInstanceOf(Date);
    const attempts = await store.listAttempts();
    expect(attempts.map((a) => a.sessionId)).toEqual(Array(4).fill(session?.id));
    expect(new Set(session?.attemptIds)).toEqual(new Set(attempts.map((a) => a.id)));
  });

  test("an interrupted session resumes where it was, the same day", async () => {
    const first = render(<Harness />);
    await click("Commencer la séance");
    await warmUp();
    await drill(1);
    first.unmount();

    render(<Harness />);
    expect(await screen.findByText("1 sur 4")).toBeInTheDocument();
    await click("Reprendre la séance");
    expect(await screen.findByText("Repartie : 2 sur 4")).toBeInTheDocument();
    expect(await store.listSessions()).toHaveLength(1);
  });

  test("says when nothing is planned, without a button to start", async () => {
    render(<Harness entries={[]} />);
    expect(await screen.findByText(/Rien au programme/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Commencer la séance" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continuer dans le parcours" })).toBeInTheDocument();
  });

  test("offline before the start, lists the reviews only", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    render(<Harness />);
    expect(await screen.findByRole("heading", { name: "Révisions" })).toBeInTheDocument();
    expect(screen.getByText("Échauffement")).toBeInTheDocument();
    expect(screen.queryByText("Repartie")).not.toBeInTheDocument();
    expect(screen.queryByText("Clôture")).not.toBeInTheDocument();
  });

  test("offline, only the reviews are done and the rest waits", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    render(<Harness />);
    await click("Commencer la séance");
    await warmUp();

    expect(await screen.findByText(/seules les révisions se font/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reprendre la séance" })).toBeDisabled();
    const [session] = await store.listSessions();
    expect(session?.endedAt).toBeNull();

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await click("Reprendre la séance");
    expect(await screen.findByText("Repartie : 1 sur 4")).toBeInTheDocument();
  });
});

const word: CorpusEntry = {
  ...base,
  id: "word.jalon",
  kind: "word",
  module: "vocabulaire",
  form: "jalon",
  theme: "projet",
  partOfSpeech: "nom",
  register: "professionnel",
  definition: "Une étape repérée.",
  nuances: [],
  examples: ["Un jalon."],
  commonMistakes: [],
};

test("a resumed session drops its notion once another one was discovered (T10.1)", async () => {
  const entries = [...corpus, word];
  render(<Harness entries={entries} />);
  await click("Commencer la séance");
  await click("Commencer");
  await click("Quitter la séance");
  expect(screen.getByText("Échauffement")).toBeInTheDocument();
  cleanup();

  const now = new Date();
  const found = {
    ...reviews.newReviewState({ itemId: word.id, cardType: "definition-to-word", now }),
    firstReviewedAt: now,
  };
  render(<Harness entries={entries} known={[found]} />);
  await screen.findByRole("button", { name: "Reprendre la séance" });
  expect(screen.queryByText("Échauffement")).not.toBeInTheDocument();
  await click("Reprendre la séance");
  // Straight to the drills: no sheet of the notion.
  await screen.findByRole("button", { name: "Lancer le défi" });
});

describe("daily session with a joute (ADR 0013)", () => {
  test("at level 2, the repartie step is a joute, counted once its debrief is reached", async () => {
    profile = await store.updateProfile({
      levels: { ...profile.levels, repartie: 2 },
      opponentVoice: true,
    });
    const grade = { score: 2, justification: "Note." };
    const api: Parameters<typeof SessionScreen>[0]["client"] = {
      ...client,
      joute: ({ exchanges, turns }) =>
        Promise.resolve(
          exchanges.length < turns
            ? { kind: "reply", reply: "Et alors ?", promptVersion: "joute@1", model: "m" }
            : {
                kind: "debrief",
                promptVersion: "joute@1",
                rubricVersion: "repartie-v1",
                model: "m",
                debrief: {
                  rubricVersion: "repartie-v1",
                  turns: exchanges.map((_, i) => ({
                    turn: i + 1,
                    criteria: { pertinence: grade, ton: grade, concision: grade, effet: grade },
                    detectedTechniques: [],
                  })),
                  bestVersion: { turn: 1, technique: technique.id, text: "Mieux." },
                  tip: "Conclus.",
                  privacyFlag: false,
                },
              },
        ),
    };
    // A voice that reads each line at once: without one, a turn waits for its reading delay.
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        onend: (() => void) | null = null;
      },
    );
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => [],
      cancel: () => undefined,
      speak: (u: { onend: () => void }) => {
        queueMicrotask(u.onend);
      },
    });
    render(<Harness entries={[...corpus, persona]} api={api} />);
    await click("Commencer la séance");
    await warmUp();
    await click("Lancer la joute");
    for (const turn of [1, 2, 3, 4]) {
      await screen.findByRole("heading", { name: `Tour ${String(turn)} sur 4` });
      fireEvent.change(await screen.findByRole("textbox", { name: "Ta réponse" }), {
        target: { value: `Réponse ${String(turn)}` },
      });
      await click("Valider");
    }
    expect(await screen.findByText("Mieux.")).toBeInTheDocument();
    await click("Continuer");

    expect(await screen.findByRole("heading", { name: "Séance terminée" })).toBeInTheDocument();
    expect(screen.getByText("1 joute")).toBeInTheDocument();
    expect(screen.getByText("Conclus.")).toBeInTheDocument();
    const attempts = await store.listAttempts();
    expect(attempts.map((a) => [a.joute?.turn, a.evaluation !== null]).sort()).toEqual(
      [1, 2, 3, 4].map((turn) => [turn, true]),
    );
    // The end of the session is written after it shows: the database must outlive it.
    await waitFor(async () => {
      expect((await store.listSessions())[0]?.endedAt).not.toBeNull();
    });
  });
});

describe("a notion with a lesson (F-44, ADR 0019)", () => {
  const figure: CorpusEntry = {
    ...base,
    id: "figure.metaphore",
    kind: "figure",
    module: "figures",
    name: "Métaphore",
    family: "analogie",
    definition: "Une chose pour une autre.",
    effect: "Une image.",
    oralUse: "En réunion.",
    classicExamples: ["Un vers."],
    conversationExamples: ["Un mur."],
    overlaps: [],
    confusions: [{ with: "Comparaison", difference: "Avec « comme »." }],
  };
  const question = {
    question: "Laquelle ?",
    options: ["Oui", "Non"],
    answer: 0,
    explanation: "Si.",
  };
  const lesson: CorpusEntry = {
    ...base,
    id: "lesson.metaphore",
    kind: "lesson",
    module: "figures",
    target: "figure.metaphore",
    idea: "Une chose pour une autre.",
    examples: [
      { situation: "A", text: "a" },
      { situation: "B", text: "b" },
      { situation: "C", text: "c" },
    ],
    trap: question,
    recognize: [question, question],
    applyTopics: ["x", "y", "z"],
    freeTopics: ["x", "y", "z", "w"],
    replies: ["Un ami : « Alors ? »", "Ta mère : « Encore ? »"],
  };

  test("is taught in the session, which keeps the steps done", async () => {
    const onNotionProgress = vi.fn();
    render(<Harness entries={[figure, lesson]} onNotionProgress={onNotionProgress} />);
    fireEvent.click(await screen.findByRole("button", { name: "Commencer la séance" }));
    expect(await screen.findByRole("heading", { name: "Métaphore" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    fireEvent.click(screen.getByRole("button", { name: "Oui" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    expect(onNotionProgress).toHaveBeenCalledWith("figure.metaphore", 1);
    await waitFor(async () => {
      const [session] = await store.listSessions();
      expect(session?.plan.steps).toContainEqual(
        expect.objectContaining({ kind: "notion", done: 1 }),
      );
    });
  });
});

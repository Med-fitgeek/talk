import type { Assessment, CorpusEntry, Profile } from "@talk/shared";
import { DEFAULT_PROFILE_SETTINGS } from "@talk/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { DexieStore, TalkDatabase } from "../../storage/dexie-store.ts";
import { AssessmentScreen } from "./AssessmentScreen.tsx";

const figure = (slug: string, name: string) =>
  ({
    id: `figure.${slug}`,
    kind: "figure",
    status: "validated",
    name,
    overlaps: [],
  }) as unknown as CorpusEntry;

/** Only the items graded on the device: no chrono, no API. */
const corpus = [
  {
    id: "sentence.test-1-plan",
    kind: "sentence",
    status: "validated",
    form: 1,
    sentence: "Il faut [faire] un plan.",
    partOfSpeech: "verbe",
    accepted: ["élaborer", "dresser", "établir"],
  } as unknown as CorpusEntry,
  {
    id: "excerpt.test-1-litote",
    kind: "excerpt",
    status: "validated",
    form: 1,
    text: "Ce n'est pas mauvais.",
    figure: "figure.litote",
  } as unknown as CorpusEntry,
  // Another version: its figure can be offered, its excerpt is never asked here.
  {
    id: "excerpt.test-2-anaphore",
    kind: "excerpt",
    status: "validated",
    form: 2,
    text: "Toujours là, toujours prêt.",
    figure: "figure.anaphore",
  } as unknown as CorpusEntry,
  figure("parallelisme", "Parallélisme"),
  figure("litote", "Litote"),
  figure("anaphore", "Anaphore"),
];

const profile = { ...DEFAULT_PROFILE_SETTINGS } as Profile;

let db: TalkDatabase;
let store: DexieStore;
beforeEach(() => {
  db = new TalkDatabase(`assessment-${crypto.randomUUID()}`);
  store = new DexieStore(db);
});
afterEach(async () => {
  cleanup();
  await db.delete();
});

function open(initial: Parameters<typeof AssessmentScreen>[0]["initial"], onChange = vi.fn()) {
  render(
    <AssessmentScreen
      corpus={corpus}
      profile={profile}
      store={store}
      initial={initial}
      onChange={onChange}
      onLeave={() => undefined}
    />,
  );
}

const only = <T,>(values: T[]) => {
  expect(values).toHaveLength(1);
  return values[0] as T;
};

describe("AssessmentScreen (F-54)", () => {
  test("gives no feedback before the end, resumes, then stores the results", async () => {
    open({ kind: "baseline", form: 1 });
    fireEvent.click(await screen.findByRole("button", { name: "Commencer" }));
    await screen.findByText("Question 1 sur 2");
    fireEvent.change(screen.getByLabelText("Ton mot"), { target: { value: "Elaborer" } });
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));

    await screen.findByText("Question 2 sur 2");
    expect(screen.queryByText(/Juste|Faux/)).toBeNull();
    const started = only(await store.listAssessments());
    expect(started.completedAt).toBeNull();
    expect(only(await store.listSessions()).endedAt).toBeNull();

    // Interrupted, then opened again: the test goes on with the next item.
    cleanup();
    open(started);
    await screen.findByText("Question 2 sur 2");
    // A figure no test shows is never offered.
    expect(screen.queryByRole("button", { name: "Parallélisme" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Anaphore" }));

    await screen.findByText("Figures reconnues");
    expect(screen.getByText("1 sur 1")).toBeTruthy();
    expect(screen.getByText("0 sur 1")).toBeTruthy();
    const done = only(await store.listAssessments()) satisfies Assessment;
    expect(done.completedAt).not.toBeNull();
    expect(done.scores).toMatchObject({
      sentences: { correct: 1, total: 1 },
      excerpts: { correct: 0, total: 1 },
    });
    expect(only(await store.listSessions())).toMatchObject({ kind: "assessment" });
    expect(only(await store.listSessions()).endedAt).not.toBeNull();
    // ADR 0012: the reviews are untouched.
    expect(await store.listReviewStates()).toEqual([]);
    expect(await store.listReviewLogs()).toEqual([]);
  });
});

import "fake-indexeddb/auto";

import { measureTextAnswer } from "@talk/engine";
import type { CorpusEntry, NewEscalierEntry } from "@talk/shared";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { DexieStore, TalkDatabase } from "../../storage/dexie-store.ts";
import { evaluateStored } from "../feedback/stored-evaluation.ts";
import { newAttempt } from "../feedback/Feedback.tsx";
import { NotebookScreen } from "./NotebookScreen.tsx";

// Fictitious data only.
const variants = [1, 2, 3].map((n) => ({
  context: `Scène ${String(n)}.`,
  theirLine: `Alors ${String(n)} ?`,
}));

describe("notebook (F-23)", () => {
  test("stores the validated version only, with three drills", async () => {
    const onAdd = vi.fn((_entry: NewEscalierEntry) => Promise.resolve());
    const client = {
      anonymize: vi.fn(() =>
        Promise.resolve({
          anonymization: {
            context: "Réunion avec un collègue.",
            theirLine: "Tu as oublié ?",
            myLine: null,
            wishedLine: null,
            privacyFlag: false,
          },
          promptVersion: "anonymize@1",
          model: "m",
        }),
      ),
      generate: vi.fn(() =>
        Promise.resolve({ variants, promptVersion: "notebook-variants@1", model: "m" }),
      ),
      transcribe: vi.fn(),
      evaluate: vi.fn(),
    };
    render(
      <NotebookScreen
        corpus={[]}
        level={1}
        entries={[]}
        onAdd={onAdd}
        onDelete={vi.fn()}
        answerMode="text"
        onAnswerModeChange={vi.fn()}
        store={{ addAttempt: vi.fn(), updateAttempt: vi.fn() }}
        client={client}
        newKey={() => "k"}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Noter une situation" }));
    fireEvent.change(screen.getByLabelText(/Le contexte/), {
      target: { value: "Réunion avec Zébulon." },
    });
    fireEvent.change(screen.getByLabelText(/La phrase de l'autre/), {
      target: { value: "Tu as oublié ?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Anonymiser" }));
    fireEvent.click(await screen.findByRole("button", { name: "Valider et créer les drills" }));
    await waitFor(() => {
      expect(onAdd).toHaveBeenCalled();
    });
    const saved = onAdd.mock.calls[0]?.[0];
    expect(saved).toMatchObject({ context: "Réunion avec un collègue.", register: "pro-assertif" });
    expect(saved?.variants.map((v) => v.id)).toEqual(["carnet.k.1", "carnet.k.2", "carnet.k.3"]);
    expect(JSON.stringify(onAdd.mock.calls)).not.toContain("Zébulon");
  });

  test("drops an answer that arrives once the form is left", async () => {
    let answer: (value: unknown) => void = () => undefined;
    const anonymize = vi.fn(
      () =>
        new Promise<never>((resolve) => {
          answer = resolve as (value: unknown) => void;
        }),
    );
    render(
      <NotebookScreen
        corpus={[]}
        level={1}
        entries={[]}
        onAdd={vi.fn()}
        onDelete={vi.fn()}
        answerMode="text"
        onAnswerModeChange={vi.fn()}
        store={{ addAttempt: vi.fn(), updateAttempt: vi.fn() }}
        client={{ anonymize, generate: vi.fn(), transcribe: vi.fn(), evaluate: vi.fn() }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Noter une situation" }));
    fireEvent.change(screen.getByLabelText(/Le contexte/), { target: { value: "Réunion." } });
    fireEvent.change(screen.getByLabelText(/La phrase de l'autre/), {
      target: { value: "Encore ?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Anonymiser" }));
    fireEvent.click(screen.getByRole("button", { name: "Retour au carnet" }));
    await act(async () => {
      answer({
        anonymization: {
          context: "Réunion.",
          theirLine: "Encore ?",
          myLine: null,
          wishedLine: null,
          privacyFlag: false,
        },
      });
      await Promise.resolve();
    });
    expect(screen.getByRole("button", { name: "Noter une situation" })).toBeInTheDocument();
  });

  test("keeps entries in the database, its export and its import, and erases them", async () => {
    const store = new DexieStore(new TalkDatabase("notebook-test"));
    const entry = await store.addEscalierEntry({
      context: "Réunion.",
      theirLine: "Encore ?",
      myLine: null,
      wishedLine: null,
      register: "informel",
      variants: [{ id: "carnet.k.1", context: "Scène.", theirLine: "Alors ?" }],
      anonymizedAt: new Date(),
    });
    const data = await store.exportData();
    expect(data.escalierEntries).toEqual([entry]);
    await store.deleteEscalierEntry(entry.id);
    expect(await store.listEscalierEntries()).toEqual([]);
    await store.importData(data);
    expect(await store.listEscalierEntries()).toEqual([entry]);
    await store.eraseAll();
    expect((await store.exportData()).escalierEntries).toEqual([]);
  });

  test("evaluates a stored drill of the notebook, its entry deleted", async () => {
    const attempt = newAttempt(
      {
        scenario: {
          id: "carnet.k.1",
          context: "Scène.",
          theirLine: "Alors ?",
          register: "informel",
        } as Extract<CorpusEntry, { kind: "scenario" }>,
        timeLimitSeconds: 20,
        techniques: [],
        imposedTechniqueId: null,
        imposedFramework: null,
      },
      {
        answerMode: "text",
        answerText: "Oui.",
        transcript: null,
        metrics: measureTextAnswer({ situationShownAt: 0, firstKeystrokeAt: 900 }),
      },
    );
    const evaluate = vi.fn(() => Promise.reject(new Error("stop here")));
    await expect(
      evaluateStored(
        [],
        { ...attempt, id: "a", profileId: "p", createdAt: new Date(), updatedAt: new Date() },
        [],
        { evaluate },
      ),
    ).rejects.toThrow("stop here");
    expect(evaluate).toHaveBeenCalledWith(
      expect.objectContaining({
        scenario: expect.objectContaining({ context: "Scène.", theirLine: "Alors ?" }) as unknown,
      }),
    );
  });
});

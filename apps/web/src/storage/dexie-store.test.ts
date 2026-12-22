import type { NewAttempt, ReviewStateData } from "@talk/shared";
import { Dexie } from "dexie";
import { afterEach, describe, expect, test } from "vitest";

import { DexieStore, TalkDatabase } from "./dexie-store.ts";

const openDatabases: TalkDatabase[] = [];
let counter = 0;

function open(name: string) {
  const db = new TalkDatabase(name);
  openDatabases.push(db);
  return new DexieStore(db, () => new Date(Date.UTC(2026, 11, 17, 10, 0, counter++)));
}

afterEach(async () => {
  for (const db of openDatabases.splice(0)) {
    db.close();
    await db.delete();
  }
});

const attempt: NewAttempt = {
  sessionId: null,
  exerciseType: "flash-drill",
  itemIds: ["scenario.oui-ou-non"],
  prompt: {
    situation: "Réponds juste par oui ou par non : ton projet est en retard ?",
    instruction: "Réponds en moins de 20 secondes.",
    constraints: [],
  },
  answerMode: "text",
  answerText: "Oui, de deux semaines, et voici le plan de rattrapage.",
  transcript: null,
  metrics: { latencyMs: 2300, wordsPerMinute: null },
  evaluation: null,
  selfEvaluation: null,
  disputed: false,
  promptVersion: "repartie-evaluate@2",
  rubricVersion: "repartie-v1",
  model: null,
};

describe("profile (F-03)", () => {
  test("is created once with defaults, then reused", async () => {
    const store = open(`p-${String(counter)}`);
    const first = await store.getProfile();
    expect(first).toMatchObject({
      sessionMinutes: 10,
      reminderTime: null,
      defaultAnswerMode: "voice",
    });
    expect(first.profileId).toBe(first.id);
    expect((await store.getProfile()).id).toBe(first.id);
  });

  test("updates only valid settings", async () => {
    const store = open(`p-${String(counter)}`);
    const updated = await store.updateProfile({ reminderTime: "07:45", sessionMinutes: 15 });
    expect(updated).toMatchObject({ reminderTime: "07:45", sessionMinutes: 15 });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(updated.createdAt.getTime());
    await expect(store.updateProfile({ reminderTime: "7h45" })).rejects.toThrow();
  });
});

describe("attempts (T1.3)", () => {
  test("survive closing and reopening the database", async () => {
    const name = `restart-${String(counter)}`;
    const before = open(name);
    const saved = await before.addAttempt(attempt);
    const profile = await before.getProfile();
    openDatabases[openDatabases.length - 1]?.close();

    const after = open(name);
    expect(await after.getAttempt(saved.id)).toEqual(saved);
    expect((await after.getProfile()).id).toBe(profile.id);
    expect(await after.listAttempts()).toEqual([saved]);
  });

  test("are listed newest first, with a limit", async () => {
    const store = open(`list-${String(counter)}`);
    const a = await store.addAttempt(attempt);
    const b = await store.addAttempt({ ...attempt, answerText: "Deuxième." });
    const c = await store.addAttempt({ ...attempt, answerText: "Troisième." });
    expect((await store.listAttempts()).map((x) => x.id)).toEqual([c.id, b.id, a.id]);
    expect((await store.listAttempts({ limit: 2 })).map((x) => x.id)).toEqual([c.id, b.id]);
  });

  test("accept the evaluation later, and reject invalid records", async () => {
    const store = open(`update-${String(counter)}`);
    const saved = await store.addAttempt(attempt);
    const evaluated = await store.updateAttempt(saved.id, {
      evaluation: { rubricVersion: "repartie-v1" },
      model: "claude-sonnet-5-5",
    });
    expect(evaluated).toMatchObject({ model: "claude-sonnet-5-5", answerText: attempt.answerText });
    await expect(store.addAttempt({ ...attempt, answerMode: "sms" as "text" })).rejects.toThrow();
    await expect(store.updateAttempt("missing", { disputed: true })).rejects.toThrow("No attempt");
  });
});

describe("review states (T2.2)", () => {
  const card = (dueAt: Date) => ({
    dueAt,
    reps: 1,
    lapses: 0,
    state: 2,
    stability: 3.2,
    cardId: "technique.reformuler:example-to-technique",
  });
  const reviewState = (itemId: string, dueAt: Date): ReviewStateData => ({
    itemId,
    cardType: "example-to-technique",
    fsrs: card(dueAt),
    status: "learning",
    firstReviewedAt: new Date(Date.UTC(2026, 11, 21, 8)),
    validProductions: [],
    lastFailedAt: null,
  });

  test("are saved, kept across a reopen, and keep the scheduler's own fields", async () => {
    const store = open("talk-review-1");
    const due = new Date(Date.UTC(2026, 11, 26, 8));
    await store.saveReviewState(reviewState("technique.reformuler", due));
    const reopened = open("talk-review-1");
    const [saved] = await reopened.listReviewStates();
    expect(saved).toMatchObject({ itemId: "technique.reformuler", status: "learning" });
    expect(saved?.fsrs).toMatchObject({ dueAt: due, stability: 3.2 });
  });

  test("one record per item and card type: saving again replaces it", async () => {
    const store = open("talk-review-2");
    await store.saveReviewState(
      reviewState("technique.reformuler", new Date(Date.UTC(2026, 11, 26))),
    );
    const first = await store.listReviewStates();
    await store.saveReviewState({
      ...reviewState("technique.reformuler", new Date(Date.UTC(2026, 11, 30))),
      status: "recognized",
    });
    const states = await store.listReviewStates();
    expect(states).toHaveLength(1);
    expect(states[0]).toMatchObject({ status: "recognized", id: first[0]?.id });
  });

  test("reject an invalid record", async () => {
    const store = open("talk-review-3");
    await expect(
      store.saveReviewState({
        ...reviewState("technique.x", new Date()),
        status: "maybe" as never,
      }),
    ).rejects.toThrow();
  });
});

test("a database from version 1, with attempts, opens at the current version and keeps them", async () => {
  const name = "talk-migration";
  const v1 = new Dexie(name);
  v1.version(1).stores({
    profiles: "id",
    attempts: "id, [profileId+createdAt], sessionId, exerciseType",
  });
  const old = open(`${name}-seed`);
  const seeded = await old.addAttempt(attempt);
  await v1.table("attempts").add(seeded);
  v1.close();

  const store = open(name);
  expect(await store.getAttempt(seeded.id)).toEqual(seeded);
  expect(await store.listReviewStates()).toEqual([]);
});

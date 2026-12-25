import { parseBackup, serializeBackup } from "@talk/engine";
import type { NewAttempt, NewSession, ReviewStateData } from "@talk/shared";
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

describe("reset for a new method (F-45)", () => {
  test("erases the progress, keeps the settings and marks the method", async () => {
    const store = open("talk-reset-1");
    await store.updateProfile({
      sessionMinutes: 15,
      reminderTime: "07:45",
      levels: { repartie: 3, structuration: 2, vocabulaire: 2, figures: 2, aisance: 1 },
      repartieLevelSince: new Date("2026-12-20T08:00:00Z"),
      seenRepartieLevel: 3,
      method: 1,
    });
    await store.saveNotionPath({ itemId: "figure.metaphore", done: 2 });

    const profile = await store.resetProgress();

    expect(profile).toMatchObject({ sessionMinutes: 15, reminderTime: "07:45", method: 2 });
    expect(profile.levels.repartie).toBe(1);
    expect(profile).not.toHaveProperty("repartieLevelSince");
    expect(profile).not.toHaveProperty("seenRepartieLevel");
    expect((await store.exportData()).notionPaths).toEqual([]);
    expect(await store.getProfile()).toEqual(profile);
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

describe("review log (T4.1a)", () => {
  const state: ReviewStateData = {
    itemId: "word.a",
    cardType: "definition-to-word",
    fsrs: { dueAt: new Date(Date.UTC(2026, 11, 24)), reps: 1, lapses: 0, state: 2 },
    status: "learning",
    firstReviewedAt: new Date(Date.UTC(2026, 11, 23)),
    validProductions: [],
    lastFailedAt: null,
  };
  const line = (reviewedAt: Date, success: boolean) => ({
    itemId: "word.a",
    cardType: "definition-to-word",
    reviewedAt,
    success,
    firstPresentation: !success,
  });

  test("keeps one line per answer, oldest first, with the card's new state", async () => {
    const store = open("talk-log-1");
    const first = line(new Date(Date.UTC(2026, 11, 23, 8)), false);
    const second = line(new Date(Date.UTC(2026, 11, 24, 8)), true);
    await store.recordCardReview(state, first);
    const saved = await store.recordCardReview({ ...state, status: "recognized" }, second);
    expect(saved.status).toBe("recognized");
    expect(await store.listReviewStates()).toHaveLength(1);
    const { id: profileId } = await store.getProfile();
    expect(await store.listReviewLogs()).toMatchObject([
      { ...first, profileId },
      { ...second, profileId },
    ]);
  });

  test("stores neither the line nor the state when one is invalid", async () => {
    const store = open("talk-log-2");
    const invalid = { ...line(new Date(), true), success: "yes" as never };
    await expect(store.recordCardReview(state, invalid)).rejects.toThrow();
    expect(await store.listReviewStates()).toEqual([]);
    expect(await store.listReviewLogs()).toEqual([]);
  });
});

describe("sessions (T4.1a)", () => {
  const session = (day: string, startedAt: Date): NewSession => ({
    kind: "daily",
    day,
    plan: { minutes: 10, steps: [{ kind: "repartie", count: 4, done: 0 }] },
    startedAt,
    endedAt: null,
    attemptIds: [],
  });

  test("are listed newest first and keep their progress", async () => {
    const store = open("talk-session-1");
    const monday = await store.addSession(session("2026-12-21", new Date("2026-12-21T08:00:00Z")));
    await store.addSession(session("2026-12-22", new Date("2026-12-22T08:00:00Z")));
    const endedAt = new Date("2026-12-21T08:12:00Z");
    await store.updateSession(monday.id, {
      plan: { minutes: 10, steps: [{ kind: "repartie", count: 4, done: 4 }] },
      attemptIds: ["a"],
      endedAt,
    });
    const reopened = open("talk-session-1");
    const sessions = await reopened.listSessions();
    expect(sessions.map((s) => s.day)).toEqual(["2026-12-22", "2026-12-21"]);
    expect(sessions[1]).toMatchObject({ endedAt, attemptIds: ["a"] });
    expect(sessions[1]?.plan.steps[0]).toMatchObject({ done: 4 });
  });

  test("reject an invalid record", async () => {
    const store = open("talk-session-2");
    await expect(store.addSession(session("23/12/2026", new Date()))).rejects.toThrow();
    await expect(store.updateSession("missing", { endedAt: null })).rejects.toThrow("No session");
  });
});

test("a database from version 2, with review states, opens at the current version and keeps them", async () => {
  const name = "talk-migration-2";
  const v2 = new Dexie(name);
  v2.version(1).stores({
    profiles: "id",
    attempts: "id, [profileId+createdAt], sessionId, exerciseType",
  });
  v2.version(2).stores({ reviewStates: "id, &[itemId+cardType]" });
  const seed = open(`${name}-seed`);
  const state = await seed.saveReviewState({
    itemId: "word.a",
    cardType: "definition-to-word",
    fsrs: { dueAt: new Date(), reps: 1, lapses: 0, state: 2 },
    status: "learning",
    firstReviewedAt: new Date(),
    validProductions: [],
    lastFailedAt: null,
  });
  await v2.table("reviewStates").add(state);
  v2.close();

  const store = open(name);
  expect(await store.listReviewStates()).toEqual([state]);
  expect(await store.listReviewLogs()).toEqual([]);
  expect(await store.listSessions()).toEqual([]);
});

describe("export, import and erasure (F-04)", () => {
  const dump = async (db: TalkDatabase) =>
    Object.fromEntries(
      await Promise.all(db.tables.map(async (t) => [t.name, await t.toArray()] as const)),
    );

  /** A store with at least one record in every table. */
  async function filled(name: string) {
    const store = open(name);
    await store.updateProfile({ sessionMinutes: 15, reminderTime: "07:45", theme: "dark" });
    await store.addAttempt(attempt);
    await store.recordCardReview(
      {
        itemId: "word.a",
        cardType: "definition-to-word",
        fsrs: { dueAt: new Date("2026-12-24T08:00:00Z"), reps: 1, lapses: 0, state: 2 },
        status: "acquired",
        firstReviewedAt: new Date("2026-12-20T08:00:00Z"),
        validProductions: [new Date("2026-12-21T08:00:00Z")],
        lastFailedAt: null,
      },
      {
        itemId: "word.a",
        cardType: "definition-to-word",
        reviewedAt: new Date("2026-12-23T08:00:00Z"),
        success: true,
        firstPresentation: false,
      },
    );
    await store.addSession({
      kind: "daily",
      day: "2026-12-23",
      plan: { minutes: 10, steps: [] },
      startedAt: new Date("2026-12-23T08:00:00Z"),
      endedAt: null,
      attemptIds: [],
    });
    await store.addAssessment({
      kind: "baseline",
      form: 1,
      answerMode: "text",
      attemptIds: [],
      answers: [],
      completedAt: null,
      scores: null,
    });
    await store.saveNotionPath({ itemId: "figure.metaphore", done: 2 });
    await store.addEscalierEntry({
      context: "Réunion.",
      theirLine: "Encore ?",
      myLine: null,
      wishedLine: null,
      register: "informel",
      variants: [{ id: "carnet.k.1", context: "Scène.", theirLine: "Alors ?" }],
      anonymizedAt: new Date("2026-12-23T08:00:00Z"),
    });
    return store;
  }

  const database = (name: string) => {
    const db = openDatabases.find((d) => d.name === name);
    if (!db) throw new Error(`No database ${name}`);
    return db;
  };

  test("goes through a file and back without loss, on every table", async () => {
    const source = await filled("talk-export-1");
    const file = serializeBackup(await source.exportData());
    const target = open("talk-import-1");
    await target.addAttempt({ ...attempt, answerText: "Remplacée." });
    const parsed = parseBackup(file);
    if (!parsed.ok) throw new Error(parsed.reason);
    await target.importData(parsed.data);

    const written = await dump(database("talk-export-1"));
    expect(Object.values(written).every((rows) => rows.length > 0)).toBe(true);
    expect(await dump(database("talk-import-1"))).toEqual(written);
  });

  // ADR 0020: files written before the theme choice still open, on "auto".
  test("imports a profile without a theme", async () => {
    const source = await filled("talk-export-3");
    const data = await source.exportData();
    delete data.profile.theme;
    const parsed = parseBackup(serializeBackup(data));
    if (!parsed.ok) throw new Error(parsed.reason);
    const target = open("talk-import-3");
    await target.importData(parsed.data);
    expect((await target.getProfile()).theme).toBeUndefined();
  });

  test("changes nothing when one record cannot be written", async () => {
    const source = await filled("talk-export-2");
    const data = await source.exportData();
    const target = await filled("talk-import-2");
    const before = await dump(database("talk-import-2"));
    const twice = [...data.sessions, ...data.sessions];
    await expect(target.importData({ ...data, sessions: twice })).rejects.toThrow();
    expect(await dump(database("talk-import-2"))).toEqual(before);
  });

  test("erases every table", async () => {
    const store = await filled("talk-erase");
    await store.eraseAll();
    const rows = Object.values(await dump(database("talk-erase"))).flat();
    expect(rows).toEqual([]);
  });
});

test("keeps one path per notion (ADR 0019)", async () => {
  const db = new TalkDatabase("talk-notion-paths");
  const store = new DexieStore(db);
  await store.saveNotionPath({ itemId: "figure.metaphore", done: 1 });
  await store.saveNotionPath({ itemId: "figure.metaphore", done: 2 });
  expect(await store.listNotionPaths()).toMatchObject([{ itemId: "figure.metaphore", done: 2 }]);
  db.close();
  await db.delete();
});

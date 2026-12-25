import type { BackupData } from "@talk/shared";
import { describe, expect, test } from "vitest";

import { parseBackup, serializeBackup } from "./backup.ts";

const ID = "3b241101-e2bb-4255-8caf-4136c566a962";
const at = new Date("2026-12-23T10:00:00.123Z");
const record = { id: ID, profileId: ID, createdAt: at, updatedAt: at };

const data: BackupData = {
  profile: {
    ...record,
    displayName: "",
    sessionMinutes: 15,
    reminderTime: "08:30",
    defaultAnswerMode: "text",
    opponentVoice: true,
    levels: { repartie: 1, structuration: 1, vocabulaire: 2, figures: 1, aisance: 1 },
    privacyAcknowledgedAt: at,
  },
  attempts: [],
  reviewStates: [
    {
      ...record,
      itemId: "word.a",
      cardType: "word-to-definition",
      // The scheduler's card is kept as it is, dates included.
      fsrs: { dueAt: at, reps: 1, lapses: 0, state: 2, lastReviewAt: at },
      status: "acquired",
      firstReviewedAt: at,
      validProductions: [at],
      lastFailedAt: null,
    },
  ],
  reviewLogs: [],
  sessions: [],
  assessments: [],
  escalierEntries: [],
  notionPaths: [],
};

const file = () => JSON.parse(serializeBackup(data)) as Record<string, unknown>;

describe("backup (F-04)", () => {
  test("reads back what it wrote, dates as Date", () => {
    expect(parseBackup(serializeBackup(data))).toEqual({ ok: true, data });
  });

  test("writes a versioned JSON file", () => {
    expect(file()).toMatchObject({ formatVersion: 1, profile: { sessionMinutes: 15 } });
  });

  test("refuses a file that is not JSON", () => {
    expect(parseBackup("Bonjour")).toEqual({ ok: false, reason: "unreadable" });
    expect(parseBackup('"Bonjour"')).toEqual({ ok: false, reason: "unreadable" });
  });

  test("reads a file written before the notebook", () => {
    const { escalierEntries: _none, ...old } = file();
    expect(parseBackup(JSON.stringify(old))).toEqual({ ok: true, data });
  });

  test("keeps the entries of the notebook, dates as Date", () => {
    const withEntry: BackupData = {
      ...data,
      escalierEntries: [
        {
          ...record,
          context: "Réunion.",
          theirLine: "Encore ?",
          myLine: null,
          wishedLine: "Oui.",
          register: "informel",
          variants: [{ id: "carnet.a.1", context: "Déjeuner.", theirLine: "Toujours toi ?" }],
          anonymizedAt: at,
        },
      ],
    };
    expect(parseBackup(serializeBackup(withEntry))).toEqual({ ok: true, data: withEntry });
  });

  test("refuses an unknown version", () => {
    const next = JSON.stringify({ ...file(), formatVersion: 2 });
    expect(parseBackup(next)).toEqual({ ok: false, reason: "version" });
  });

  test("refuses the whole file for one invalid record", () => {
    const broken = JSON.stringify({ ...file(), attempts: [{ id: ID }] });
    expect(parseBackup(broken)).toEqual({ ok: false, reason: "invalid" });
    const { sessions: _, ...missing } = file();
    expect(parseBackup(JSON.stringify(missing))).toEqual({ ok: false, reason: "invalid" });
  });

  test("refuses records that are not the profile's", () => {
    const other = "9b2b4f0e-52e1-4c40-9f67-0c1d0c2f9b10";
    const [state] = data.reviewStates;
    const foreign = serializeBackup({
      ...data,
      reviewStates: state ? [{ ...state, profileId: other }] : [],
    });
    expect(parseBackup(foreign)).toEqual({ ok: false, reason: "invalid" });
  });
});

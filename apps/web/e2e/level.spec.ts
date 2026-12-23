import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import { type Page, expect, test } from "@playwright/test";

import { openFree } from "./framework.ts";

// T5.5b (F-24): level 2 opens by its rule. The history is imported, the last drill is played, and
// /evaluate is answered here: e2e runs must not spend API credit.
test.use({ viewport: { width: 375, height: 812 } });

const SHOTS = process.env["SHOTS_DIR"];

const date = (iso: string) => ({ $date: iso });
const profileId = randomUUID();
const record = (minute: number) => {
  const at = date(new Date(Date.UTC(2026, 11, 20, 9, minute)).toISOString());
  return { id: randomUUID(), profileId, createdAt: at, updatedAt: at };
};
const grade = { score: 2, justification: "Note de test." };
const evaluation = {
  rubricVersion: "repartie-v1",
  criteria: { pertinence: grade, ton: grade, concision: grade, effet: grade },
  detectedTechniques: [],
  improvement: "Termine sur une question.",
  modelAnswers: [
    { technique: "technique.reformuler", text: "Une réponse." },
    { technique: "technique.demander-une-precision", text: "Une autre." },
  ],
  privacyFlag: false,
};

/** Five basic techniques acquired and nine graded drills: one drill short of level 2. */
const history = () => ({
  formatVersion: 1,
  profile: {
    ...record(0),
    id: profileId,
    displayName: "",
    sessionMinutes: 10,
    reminderTime: null,
    defaultAnswerMode: "text",
    opponentVoice: false,
    levels: { repartie: 1, structuration: 1, vocabulaire: 1, figures: 1, aisance: 1 },
    privacyAcknowledgedAt: date("2026-12-20T09:00:00.000Z"),
  },
  attempts: Array.from({ length: 9 }, (_, i) => ({
    ...record(i + 1),
    sessionId: null,
    exerciseType: "flash-drill",
    itemIds: ["scenario.trop-lent"],
    prompt: {
      situation: "Point.\nTu mets trop de temps.",
      instruction: "",
      constraints: ["register:pro-assertif", "timeLimitSeconds:20"],
    },
    answerMode: "text",
    answerText: "Sur quel dossier ?",
    transcript: null,
    metrics: { latencyMs: 3000, wordsPerMinute: null },
    evaluation,
    selfEvaluation: null,
    disputed: false,
    promptVersion: "repartie-evaluate@2",
    rubricVersion: "repartie-v1",
    model: "m",
  })),
  reviewStates: [
    "reformuler",
    "demander-une-precision",
    "retourner-la-question",
    "conceder-puis-contrer",
    "silence-assume",
  ].map((name) => ({
    ...record(20),
    itemId: `technique.${name}`,
    cardType: "example-to-technique",
    fsrs: { dueAt: date("2027-03-01T09:00:00.000Z"), reps: 4, lapses: 0, state: 2 },
    status: "acquired",
    firstReviewedAt: date("2026-12-01T09:00:00.000Z"),
    validProductions: [date("2026-12-10T09:00:00.000Z")],
    lastFailedAt: null,
  })),
  reviewLogs: [],
  sessions: [],
  assessments: [],
  escalierEntries: [],
});

async function importFile(page: Page, content: string) {
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "talk-export.json",
    mimeType: "application/json",
    buffer: Buffer.from(content),
  });
  await page.getByRole("button", { name: "Remplacer mes données" }).click();
}

test("level 2 opens after the tenth graded drill, and survives export and import", async ({
  page,
}) => {
  await page.route("**/evaluate", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const done = {
      evaluation,
      promptVersion: "repartie-evaluate@2",
      rubricVersion: "repartie-v1",
      model: "m",
    };
    return route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
      body: `event: done\ndata: ${JSON.stringify(done)}\n\n`,
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await importFile(page, JSON.stringify(history()));

  await page.getByRole("button", { name: "Progression" }).click();
  await expect(page.getByRole("heading", { name: "Repartie : niveau 1" })).toBeVisible();
  await expect(page.getByText("(9 sur 10)")).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/level-1.png` });

  await openFree(page, "Drill éclair");
  await page.getByRole("button", { name: "Lancer le drill" }).click();
  await page.getByRole("textbox", { name: "Ta réponse" }).fill("Sur quel dossier ?");
  await page.getByRole("button", { name: "Valider" }).click();

  const opened = page.getByRole("status").filter({ hasText: "Niveau 2 de repartie ouvert" });
  await expect(opened).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/level-opened.png` });
  await opened.getByRole("button", { name: "Compris" }).click();
  await expect(opened).toBeHidden();

  // The chrono, the techniques and what is left to do follow the level.
  await openFree(page, "Drill éclair");
  await expect(page.getByText("moins de 15 secondes")).toBeVisible();
  await page.getByRole("button", { name: "Techniques" }).click();
  await expect(page.getByRole("button", { name: /Recadrer/ })).toBeVisible();
  await page.getByRole("button", { name: "Progression" }).click();
  await expect(page.getByRole("heading", { name: "Repartie : niveau 2" })).toBeVisible();
  await expect(page.getByText("Joutes terminées : 0 sur 3")).toBeVisible();
  // The fast drills of level 1 do not count towards level 3.
  await expect(page.getByText("pas encore mesuré (0 sur 10)")).toBeVisible();
  await expect(page.getByText("depuis l'ouverture de ce niveau")).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/level-2.png` });

  await page.getByRole("button", { name: "Réglages" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter mes données" }).click();
  const exported = readFileSync(await (await download).path(), "utf8");
  expect((JSON.parse(exported) as { profile: unknown }).profile).toMatchObject({
    levels: { repartie: 2 },
    seenRepartieLevel: 2,
    repartieLevelSince: { $date: expect.stringMatching(/^20/) as unknown },
  });
  await importFile(page, exported);
  await page.getByRole("button", { name: "Progression" }).click();
  await expect(page.getByRole("heading", { name: "Repartie : niveau 2" })).toBeVisible();
});

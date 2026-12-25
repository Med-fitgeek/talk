// The API answered in the browser, and a history one drill short of level 2: e2e runs must not
// spend API credit.
import { randomUUID } from "node:crypto";

import type { Page } from "@playwright/test";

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
export const history = () => ({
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
    method: 2,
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

export async function importFile(page: Page, content: string) {
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "talk-export.json",
    mimeType: "application/json",
    buffer: Buffer.from(content),
  });
  await page.getByRole("button", { name: "Remplacer mes données" }).click();
}

export const sse = (data: unknown) => ({
  status: 200,
  headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
  body: `event: done\ndata: ${JSON.stringify(data)}\n\n`,
});

const debrief = {
  rubricVersion: "repartie-v1",
  turns: [1, 2, 3, 4].map((turn) => ({
    turn,
    criteria: { pertinence: grade, ton: grade, concision: grade, effet: grade },
    detectedTechniques: [],
  })),
  bestVersion: { turn: 2, technique: "technique.reformuler", text: "Une version plus nette." },
  tip: "Termine sur une question.",
  privacyFlag: false,
};

/** Answers /joute; the first `failures` debriefs end in an error. */
export async function fakeJoute(page: Page, failures = 0) {
  let left = failures;
  await page.route("**/joute", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const { exchanges, turns } = route.request().postDataJSON() as {
      exchanges: unknown[];
      turns: number;
    };
    if (exchanges.length < turns) {
      return route.fulfill(
        sse({
          kind: "reply",
          reply: `Réplique ${String(exchanges.length + 1)} : et alors ?`,
          promptVersion: "joute@1",
          model: "claude-sonnet-5-5",
        }),
      );
    }
    if (left-- > 0) {
      return route.fulfill({
        status: 200,
        headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
        body: `event: error\ndata: {"error":"evaluation_failed"}\n\n`,
      });
    }
    return route.fulfill(
      sse({
        kind: "debrief",
        debrief,
        promptVersion: "joute@1",
        rubricVersion: "repartie-v1",
        model: "claude-sonnet-5-5",
      }),
    );
  });
}

export async function fakeNotebook(page: Page) {
  await page.route("**/anonymize", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return route.fulfill(
      sse({
        anonymization: {
          context: "Point d'équipe avec un collègue, sur le suivi d'un dossier.",
          theirLine: "Tu as encore oublié de prévenir le client ?",
          myLine: "Euh, je crois pas.",
          wishedLine: null,
          privacyFlag: false,
        },
        promptVersion: "anonymize@1",
        model: "claude-haiku-5-5",
      }),
    );
  });
  await page.route("**/generate", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return route.fulfill(
      sse({
        variants: [1, 2, 3].map((n) => ({
          context: `Scène fictive ${String(n)}.`,
          theirLine: `Réplique fictive ${String(n)} ?`,
        })),
        promptVersion: "notebook-variants@1",
        model: "claude-haiku-5-5",
      }),
    );
  });
}

/** Answers /evaluate with the same grades for every drill. */
export async function fakeEvaluate(page: Page) {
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
}

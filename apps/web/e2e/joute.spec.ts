import { type Page, expect, test } from "@playwright/test";

import { openFree } from "./framework.ts";

// T5.2b and T5.3 (F-21, F-14) on a phone-sized screen. /joute is answered here and the voice is
// faked: e2e runs must not spend API credit, and headless Chrome reads nothing aloud.
test.use({ viewport: { width: 375, height: 812 } });

const SHOTS = process.env["SHOTS_DIR"];

const grade = { score: 2, justification: "Note de test." };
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

const sse = (data: unknown) => ({
  status: 200,
  headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
  body: `event: done\ndata: ${JSON.stringify(data)}\n\n`,
});

/** Answers /joute; the first `failures` debriefs end in an error. */
async function fakeJoute(page: Page, failures = 0) {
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

declare global {
  interface Window {
    spoken: { text: string; lang: string; end: () => void }[];
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.spoken = [];
    Object.assign(window.speechSynthesis, {
      cancel: () => undefined,
      getVoices: () => [],
      speak: (u: SpeechSynthesisUtterance) => {
        window.spoken.push({
          text: u.text,
          lang: u.lang,
          end: () => {
            u.onend?.(new Event("end") as SpeechSynthesisEvent);
          },
        });
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
});

async function start(page: Page) {
  await openFree(page, "Joute");
  await page.getByRole("radio", { name: "À l'écrit" }).check();
  await page.getByRole("button", { name: "Lancer la joute" }).click();
}

async function answer(page: Page, turn: number, text: string) {
  await expect(page.getByRole("heading", { name: `Tour ${String(turn)} sur 4` })).toBeVisible();
  const field = page.getByRole("textbox", { name: "Ta réponse" });
  await field.fill(text);
  await expect(page.getByRole("button", { name: "Valider" })).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Valider" }).click();
}

async function noOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("a joute of 4 turns: the line is read before the chrono, then one debrief", async ({
  page,
}) => {
  await fakeJoute(page);
  await start(page);
  for (const turn of [1, 2, 3, 4]) {
    // While the line is read, there is no chrono and nothing to answer.
    await expect(page.getByText("La réplique est lue.")).toBeVisible();
    await expect(page.getByRole("timer")).toHaveCount(0);
    await expect(page.getByRole("textbox")).toHaveCount(0);
    if (SHOTS && turn === 1) await page.screenshot({ path: `${SHOTS}/joute-lecture.png` });
    await page.evaluate(() => window.spoken.at(-1)?.end());
    await expect(page.getByRole("timer")).toBeVisible();
    if (SHOTS && turn === 2) await page.screenshot({ path: `${SHOTS}/joute-tour.png` });
    await answer(page, turn, `Ma réponse ${String(turn)}.`);
  }
  await expect(page.getByRole("heading", { name: "Debrief" })).toBeVisible();
  await expect(page.getByText("Termine sur une question.")).toBeVisible();
  await expect(page.getByText("Une version plus nette.")).toBeVisible();
  await expect(page.getByText(/^Rapidité : 3/)).toHaveCount(4);
  await noOverflow(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/joute-debrief.png`, fullPage: true });
  expect(await page.evaluate(() => window.spoken.map((s) => s.lang))).toEqual(
    Array(4).fill("fr-FR"),
  );

  await page.getByRole("button", { name: "Progression" }).click();
  await page.getByRole("button", { name: "Historique" }).click();
  await page.locator("summary").first().click();
  await expect(page.locator("p.hint", { hasText: "Tour 4 sur 4" })).toBeVisible();
  await expect(page.locator("details[open]").getByText("Termine sur une question.")).toBeVisible();
});

test("a failed debrief is asked again, on screen or from the history", async ({ page }) => {
  await fakeJoute(page, 2);
  await page.getByRole("button", { name: "Réglages" }).click();
  const voice = page.getByRole("checkbox", { name: /Lire les répliques/ });
  await voice.click();
  await expect(voice).not.toBeChecked();
  await start(page);
  // The voice off: the chrono starts at once, and nothing is read.
  for (const turn of [1, 2, 3, 4]) await answer(page, turn, `Ma réponse ${String(turn)}.`);
  expect(await page.evaluate(() => window.spoken.length)).toBe(0);
  await page.getByRole("button", { name: "Redemander le debrief" }).click();
  await expect(page.getByRole("button", { name: "Redemander le debrief" })).toBeVisible();

  await page.getByRole("button", { name: "Progression" }).click();
  await page.getByRole("button", { name: "Historique" }).click();
  await page.locator("summary").first().click();
  await page.getByRole("button", { name: "Demander le debrief de la joute" }).click();
  await expect(page.locator("details[open]").getByText("Termine sur une question.")).toBeVisible();
  // Every turn got its grades at once.
  await page.locator("summary").nth(3).click();
  await expect(page.getByRole("button", { name: /debrief/ })).toHaveCount(0);
});

test("offline, the joute says it needs the network", async ({ page, context }) => {
  await openFree(page, "Joute");
  await context.setOffline(true);
  await expect(page.getByText("La joute demande une connexion réseau.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Lancer la joute" })).toBeDisabled();
});

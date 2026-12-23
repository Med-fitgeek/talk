import { type Page, expect, test } from "@playwright/test";

import { fakeJoute } from "./fakes.ts";
import { leaveExercise, openFormat, writeAnswers } from "./framework.ts";

// T5.2b and T5.3 (F-21, F-14) on a phone-sized screen. /joute is answered here and the voice is
// faked: e2e runs must not spend API credit, and headless Chrome reads nothing aloud.
test.use({ viewport: { width: 375, height: 812 } });

const SHOTS = process.env["SHOTS_DIR"];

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
  await openFormat(page, "Joute");
  await writeAnswers(page);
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
  await expect(page.getByText("Une version plus nette.")).toBeHidden();
  await page.locator("summary", { hasText: "Tour 2 sur 4" }).click();
  await expect(page.getByText("Une version plus nette.")).toBeVisible();
  await expect(page.getByText(/^Rapidité : 3/)).toHaveCount(4);
  await noOverflow(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/joute-debrief.png`, fullPage: true });
  expect(await page.evaluate(() => window.spoken.map((s) => s.lang))).toEqual(
    Array(4).fill("fr-FR"),
  );

  await leaveExercise(page);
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
  // Each turn waits for its reading delay, 3 to 10 s (ADR 0014).
  test.slow();
  await start(page);
  // The voice off: the line is there to be read, without a chrono, and nothing is read aloud.
  await expect(page.getByText("Lis la réplique : le chrono va partir.")).toBeVisible();
  await expect(page.locator(".their-line")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveCount(0);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  for (const turn of [1, 2, 3, 4]) await answer(page, turn, `Ma réponse ${String(turn)}.`);
  expect(await page.evaluate(() => window.spoken.length)).toBe(0);
  await page.getByRole("button", { name: "Redemander le debrief" }).click();
  await expect(page.getByRole("button", { name: "Redemander le debrief" })).toBeVisible();

  await leaveExercise(page);
  await page.getByRole("button", { name: "Progression" }).click();
  await page.getByRole("button", { name: "Historique" }).click();
  await page.locator("summary").first().click();
  await page.getByRole("button", { name: "Demander le debrief de la joute" }).click();
  await expect(page.locator("details[open]").getByText("Termine sur une question.")).toBeVisible();
  // Every turn got its grades at once.
  await page.locator("summary").filter({ hasNotText: "Pourquoi ces notes" }).nth(3).click();
  await expect(page.getByRole("button", { name: /debrief/ })).toHaveCount(0);
});

test("offline, the joute says it needs the network", async ({ page, context }) => {
  await openFormat(page, "Joute");
  await context.setOffline(true);
  await expect(page.getByText("La joute demande une connexion réseau.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Lancer la joute" })).toBeDisabled();
});

import { expect, test } from "@playwright/test";

import { history, importFile } from "./fakes.ts";
import { leaveExercise, openFormat, openPaths, writeAnswers } from "./framework.ts";

// T5.0: the defects of the milestone 4 acceptance run, on a phone-sized screen.
test.use({ viewport: { width: 375, height: 812 } });

const SHOTS = process.env["SHOTS_DIR"];

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-23T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
});

test("the home screen of the first day announces no production time", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Commencer la séance" })).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/6-accueil.png` });
  const session = page.getByRole("region", { name: /^Ta séance du jour/ });
  await expect(session.getByRole("heading", { name: /10 min/ })).toBeVisible();
  // The headline reads in ink on the glass card (a paragraph rule once greyed it out).
  await expect(session.locator(".hero-title")).toHaveCSS("color", "rgb(20, 18, 15)");
  await session.getByText("Voir le détail").click();
  await expect(session.getByRole("listitem").filter({ hasText: "4 défis éclairs" })).toBeVisible();
  await expect(session.getByText(/prise de parole|productions/)).toHaveCount(0);
});

test("the Valider button of a written drill is on screen", async ({ page }) => {
  await openFormat(page, "Défi éclair");
  await writeAnswers(page);
  await page.getByRole("button", { name: "Lancer le défi" }).click();
  await expect(page.getByRole("textbox", { name: "Ta réponse" })).toBeFocused();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/2-drill.png` });
  await expect(page.getByRole("button", { name: "Valider" })).toBeInViewport({ ratio: 1 });
  // With the keyboard of a phone open, about half of the screen is left.
  await page.setViewportSize({ width: 375, height: 460 });
  await page.getByRole("textbox", { name: "Ta réponse" }).pressSequentially("Oui.");
  await expect(page.getByRole("button", { name: "Valider" })).toBeInViewport({ ratio: 1 });
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/2-drill-clavier.png` });
});

test("an exercise has no tabs, and its cross leads back", async ({ page }) => {
  await openFormat(page, "Défi éclair");
  await expect(page.getByRole("button", { name: "Lancer le défi" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Réglages" })).toHaveCount(0);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/3-exercice.png` });
  await page.getByRole("button", { name: "Retour : Repartie" }).click();
  // A look at another view keeps the category; a second tap changes nothing (ADR 0015).
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Parcours", exact: true }).click();
  await page.getByRole("button", { name: "Structuration" }).click();
  await page.getByRole("button", { name: "Parcours", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Parler clair" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Parcours", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Parler clair" })).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/3-parcours.png` });
});

test("an answer given offline is evaluated from the history", async ({ page, context }) => {
  const grade = { score: 2, justification: "Note de test." };
  await page.route("**/evaluate", (route) =>
    route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
      body: `event: done\ndata: ${JSON.stringify({
        evaluation: {
          rubricVersion: "repartie-v1",
          criteria: { pertinence: grade, ton: grade, concision: grade, effet: grade },
          detectedTechniques: [],
          improvement: "Ajoute une échéance.",
          modelAnswers: [
            { technique: "technique.reformuler", text: "Tu parles de quel délai ?" },
            { technique: "technique.reformuler", text: "Lequel ?" },
          ],
          privacyFlag: false,
        },
        promptVersion: "repartie-evaluate@3",
        rubricVersion: "repartie-v1",
        model: "claude-sonnet-5-5",
      })}\n\n`,
    }),
  );
  await openFormat(page, "Défi éclair");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Lancer le défi" }).click();
  await page.getByRole("textbox", { name: "Ta réponse" }).fill("Tu parles de quel délai ?");
  await page.getByRole("button", { name: "Valider" }).click();
  await context.setOffline(false);
  await leaveExercise(page);
  await page.getByRole("button", { name: "Progression" }).click();
  await page.getByRole("button", { name: "Historique" }).click();
  await page.locator("summary").first().click();
  const evaluate = page.getByRole("button", { name: "Évaluer" });
  await evaluate.scrollIntoViewIfNeeded();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/7-historique.png` });
  await evaluate.click();
  await expect(page.getByText("Ajoute une échéance.")).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/7-evaluee.png`, fullPage: true });
});

test("the PREP sheet addresses the learner as tu", async ({ page }) => {
  await openPaths(page);
  await page.getByRole("button", { name: "Structuration" }).click();
  await page.getByRole("button", { name: /^Niveau 1/ }).click();
  await page.getByRole("button", { name: /^PREP/ }).click();
  const guidance = page.getByText("Pourquoi tu penses cela.");
  await expect(guidance).toBeVisible();
  await guidance.scrollIntoViewIfNeeded();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/4-fiche-prep.png` });
});

// T8.3 (WCAG 1.4.4): at twice the text size, a row wraps before its words break letter by letter.
test("a folded level and the path's progress keep their width at 200% text", async ({ page }) => {
  await importFile(page, JSON.stringify(history()));
  await page.getByRole("button", { name: "Parcours", exact: true }).click();
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const width = async (selector: string) => (await page.locator(selector).boundingBox())?.width;
  expect(await width(".level:enabled .path-body")).toBeGreaterThan(160);
  expect(await width(".level:enabled .path-progress")).toBeGreaterThan(90);
});

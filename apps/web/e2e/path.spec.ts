import { type Page, expect, test } from "@playwright/test";

import { PREP_SHIPPED, answerSteps, openPaths } from "./framework.ts";

// T6.3b (F-22, F-30, F-02): the paths and the sheets of their steps, on a phone, without network.
test.use({ viewport: { width: 375, height: 812 } });

const SHOTS = process.env["SHOTS_DIR"];

async function shot(page: Page, name: string, fullPage = false) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage });
}

/** Nothing is wider than the screen. */
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
}

test("the paths open offline and every open step can be read", async ({ page, context }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await openPaths(page);
  await expect(page.getByText(/prête à fonctionner hors-ligne/)).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await openPaths(page);
  await expect(page.getByRole("button", { name: /^Repartie/ })).toContainText("0 sur 14");
  await expect(page.getByRole("button", { name: /^Vocabulaire/ })).toContainText("0 sur 4");
  await expect(page.getByRole("button", { name: /^Figures de style/ })).toContainText("0 sur 3");
  await expect(page.getByRole("button", { name: /^Réviser tout/ })).toBeVisible();
  await fits(page);
  await shot(page, "home", true);

  await page.getByRole("button", { name: /^Repartie/ }).click();
  const level1 = page.getByRole("region", { name: /Niveau 1/ });
  await expect(level1.getByRole("button")).toHaveCount(5);
  await expect(level1.getByRole("button").first()).toContainText("Reformuler");
  await expect(page.getByRole("button", { name: /Recadrer/ })).toBeDisabled();
  await expect(page.getByText("Techniques de base acquises : 0 sur 5")).toBeVisible();
  await fits(page);
  await shot(page, "repartie", true);

  await level1.getByRole("button", { name: /Silence assumé/ }).click();
  await expect(page.getByRole("article", { name: "Silence assumé" })).toContainText(
    "Marquer une pause volontaire",
  );
  await fits(page);
  // T6.3c: behind the framework of the day, nothing to train yet.
  await expect(page.getByRole("button", { name: "Drill à technique imposée" })).toBeDisabled();
  await expect(page.getByText(/Au plus tôt dans \d+ jours/)).toBeVisible();
  await shot(page, "technique");
  await shot(page, "technique-full", true);
  await page.getByRole("button", { name: "Retour : Repartie" }).click();
  await page.getByRole("button", { name: "Retour au parcours" }).click();

  await page.getByRole("button", { name: /^Structuration/ }).click();
  await expect(page.getByRole("region", { name: "Niveaux 2 à 6" })).toContainText("À venir.");
  await shot(page, "structuration");
  if (PREP_SHIPPED) {
    await page.getByRole("button", { name: /PREP/ }).click();
    const sheet = page.getByRole("article", { name: "PREP" });
    await expect(sheet).toContainText("Ta réponse ou ta position");
    await expect(sheet).toContainText("Faut-il passer les réunions d'équipe à 30 minutes ?");
    await fits(page);
    // Today's notion: discovered from its step, offline, then the talk opens.
    await expect(sheet.getByRole("button", { name: "Prise de parole" })).toBeDisabled();
    await sheet.getByRole("button", { name: "Découvrir" }).scrollIntoViewIfNeeded();
    await shot(page, "prep-to-discover");
    await sheet.getByRole("button", { name: "Découvrir" }).click();
    await page.getByRole("button", { name: "Passer à la carte" }).click();
    await answerSteps(page, "Découvrir");
    await page.getByRole("button", { name: "Suivant" }).click();
    await expect(page.getByText("Découverte faite.")).toBeVisible();
    await page.getByRole("button", { name: "Retour : PREP" }).click();
    await expect(sheet).toContainText("En cours");
    await expect(sheet.getByRole("button", { name: "Prise de parole" })).toBeEnabled();
    await sheet.getByRole("button", { name: "Prise de parole" }).scrollIntoViewIfNeeded();
    await shot(page, "prep-in-progress");
    await page.getByRole("button", { name: "Retour : Structuration" }).click();
  }
  await page.getByRole("button", { name: "Retour au parcours" }).click();

  await page.getByRole("button", { name: /^Vocabulaire/ }).click();
  await shot(page, "vocabulaire", true);
  await page.getByRole("button", { name: /60 mots et expressions/ }).click();
  const words = page.getByRole("article", { name: "60 mots et expressions" });
  await expect(words).toContainText("0 vu sur 60, 0 acquis");
  // T6.3d: the level's introduction, offline like the rest of the corpus.
  await expect(words).toContainText("Ce niveau réunit des verbes précis");
  await words.getByText("Les éléments du niveau (60)").click();
  await expect(words.getByRole("listitem")).toHaveCount(60);
  await fits(page);
  await shot(page, "niveau-mots");
  await page.getByRole("button", { name: "Retour : Vocabulaire" }).click();
  await page.getByRole("button", { name: "Retour au parcours" }).click();

  await page.getByRole("button", { name: /^Figures de style/ }).click();
  await expect(page.getByRole("button", { name: /figures/ })).toHaveCount(3);
  await shot(page, "figures", true);
});

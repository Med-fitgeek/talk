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
  await expect(page.getByRole("button", { name: /^Niveau 1/ })).toContainText(
    "0 sur 5 techniques acquises",
  );
  await expect(page.getByRole("button", { name: /^Réviser tout/ })).toBeVisible();
  await fits(page);

  await expect(page.getByRole("button", { name: /^Niveau 2/ })).toBeDisabled();
  await expect(page.getByText("Techniques de base acquises : 0 sur 5")).toBeVisible();
  await fits(page);
  await shot(page, "repartie", true);

  await page.getByRole("button", { name: /^Niveau 1/ }).click();
  const level1 = page.getByRole("list", { name: "Niveau 1" });
  await expect(level1.getByRole("button")).toHaveCount(5);
  await expect(level1.getByRole("button").first()).toContainText("Reformuler");
  await fits(page);

  await level1.getByRole("button", { name: /Silence assumé/ }).click();
  const intro = page.getByRole("article", { name: "Silence assumé" });
  await expect(intro).toContainText("tu laisses passer deux ou trois secondes");
  await expect(intro).toContainText("5 étapes, de la leçon au défi.");
  await fits(page);
  // Before its discovery there is nothing to train: the path, and the sheet one tap away.
  await expect(page.getByRole("button", { name: "Défi avec cette technique" })).toHaveCount(0);
  await expect(page.getByRole("dialog").getByRole("button", { name: "Découvrir" })).toBeVisible();
  await intro.getByText("Quand l'utiliser, quand l'éviter").click();
  await expect(intro).toContainText("Face à une provocation");
  await intro.getByText("Tous les exemples").click();
  await expect(intro).toContainText("Dans un magasin");
  await expect(intro).toContainText("Franchement, est-ce que tu sais ce que tu fais ?");
  await fits(page);
  await shot(page, "technique");
  await shot(page, "technique-full", true);
  // The panel closes on Escape, on its backdrop and on its cross.
  const panel = page.getByRole("dialog");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  // Focus goes back to the step that opened the panel.
  await expect(level1.getByRole("button", { name: /Silence assumé/ })).toBeFocused();
  await level1.getByRole("button", { name: /Silence assumé/ }).click();
  await page.mouse.click(20, 20);
  await expect(panel).toBeHidden();
  await level1.getByRole("button", { name: /Silence assumé/ }).click();
  await panel.getByRole("button", { name: "Fermer" }).click();
  await expect(panel).toBeHidden();

  await page.getByRole("button", { name: "Revenir aux niveaux" }).click();
  await page.getByRole("button", { name: "Structuration" }).click();
  await expect(page.getByRole("region", { name: "Niveaux 2 à 6" })).toContainText("À venir.");
  await shot(page, "structuration");
  if (PREP_SHIPPED) {
    await page.getByRole("button", { name: /^Niveau 1/ }).click();
    await page.getByRole("button", { name: /^PREP/ }).click();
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
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Revenir aux niveaux" }).click();
  }

  await page.getByRole("button", { name: "Vocabulaire" }).click();
  await shot(page, "vocabulaire", true);
  await page.getByRole("button", { name: /^Niveau 1/ }).click();
  await page.getByRole("button", { name: "S'entraîner sur ce niveau" }).click();
  const words = page.getByRole("article", { name: "Le mot juste" });
  await expect(words).toContainText("0 vu sur 60, 0 acquis");
  // T6.3d: the level's introduction, offline like the rest of the corpus.
  await expect(words).toContainText("contre le mot juste");
  await words.getByRole("button", { name: "Voir les 60 éléments" }).click();
  await expect(words.getByRole("listitem")).toHaveCount(60);
  await fits(page);
  await shot(page, "niveau-mots");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Revenir aux niveaux" }).click();
  await page.getByRole("button", { name: "Figures de style" }).click();
  await expect(page.locator(".level")).toHaveCount(3);
  await shot(page, "figures", true);
});

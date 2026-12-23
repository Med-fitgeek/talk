// PREP ships only once the user has validated its file, so the specs run either way. When it
// ships, it is the very first new notion (pedagogy.md: framework first on a tie).
import { readFileSync } from "node:fs";

import type { Page } from "@playwright/test";

export const PREP_SHIPPED = /^status: validated$/m.test(
  readFileSync(new URL("../../../content/framework/prep.md", import.meta.url), "utf8"),
);

export const PREP_STEPS = ["Point", "Raison", "Exemple", "Point"];

/** The exercises outside the daily session, where the app opens. */
export async function openFree(page: Page) {
  await page.getByRole("button", { name: "Libre" }).click();
}

export async function reloadFree(page: Page) {
  await page.reload();
  await openFree(page);
}

/** Types the steps of the card on screen. */
export async function answerSteps(page: Page) {
  const reviews = page.getByRole("region", { name: "Révisions du jour" });
  for (const [i, step] of PREP_STEPS.entries()) {
    await reviews.getByRole("textbox", { name: `Étape ${String(i + 1)}` }).fill(step);
  }
  await reviews.getByRole("button", { name: "Valider" }).click();
}

/**
 * The day before a scenario starts, when PREP ships: introduces it and answers its card right,
 * so that the scenario's own days go as they do without it. The app must already be open.
 */
export async function introducePrep(page: Page, at: string) {
  if (!PREP_SHIPPED) return;
  await page.clock.setFixedTime(new Date(at));
  await reloadFree(page);
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.getByRole("button", { name: "Passer à la carte" }).click();
  await answerSteps(page);
  await page.getByRole("button", { name: "Suivant" }).click();
}

// PREP ships only once the user has validated its file, so the specs run either way. When it
// ships, it is the very first new notion (pedagogy.md: framework first on a tie).
import { readFileSync } from "node:fs";

import { type Page, expect } from "@playwright/test";

export const PREP_SHIPPED = /^status: validated$/m.test(
  readFileSync(new URL("../../../content/framework/prep.md", import.meta.url), "utf8"),
);

export const PREP_STEPS = ["Point", "Raison", "Exemple", "Point"];

/** How each format is reached from the home page of the paths. */
const ROUTES = {
  "Toutes les révisions": ["Repartie", /^Réviser tout/],
  "Drill éclair": ["Repartie", "Drill mélangé"],
  Joute: ["Repartie", "Joute"],
  Carnet: ["Repartie", "Carnet"],
  "Prise de parole": ["Structuration", /PREP/, "Prise de parole"],
  "Production libre": [
    "Vocabulaire",
    /mots et expressions (En cours|À découvrir|Acquise)/,
    "Production libre",
  ],
} satisfies Record<string, (string | RegExp)[]>;

export type Format = keyof typeof ROUTES;

/** An exercise has no tab bar: its cross leads out of it. */
export async function leaveExercise(page: Page) {
  const cross = page.locator(".quit:visible");
  if ((await cross.count()) > 0) await cross.click();
}

/** Switches a drill or a talk to writing, from its intro. */
export async function writeAnswers(page: Page) {
  const spoken = page.getByRole("button", { name: "Répondre : à l'oral (changer)" });
  const written = page.getByRole("button", { name: "Répondre : à l'écrit (changer)" });
  await expect(spoken.or(written)).toBeVisible();
  if (await spoken.isVisible()) await spoken.click();
  await expect(written).toBeVisible();
}

/** The paths, from anywhere, on whatever category was last consulted. */
export async function openPaths(page: Page) {
  await leaveExercise(page);
  const panel = page.getByRole("dialog");
  if (await panel.isVisible()) await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Parcours", exact: true }).click();
  const categories = page.getByRole("navigation", { name: "Catégories" });
  const back = page.locator(".back:visible");
  // The notebook covers the categories.
  await expect(categories.or(back)).toBeVisible();
  if (await back.isVisible()) await back.click();
  await expect(categories).toBeVisible();
}

export async function chooseFormat(page: Page, format: Format) {
  await openPaths(page);
  for (const name of ROUTES[format]) {
    await page.getByRole("button", { name, exact: typeof name === "string" }).click();
  }
}

/** The paths, on the mixed reviews unless another format is asked. */
export async function openFormat(page: Page, format: Format = "Toutes les révisions") {
  await chooseFormat(page, format);
}

export async function reloadFormat(page: Page, format?: Format) {
  await page.reload();
  await openFormat(page, format);
}

/** Types the steps of the card on screen. */
export async function answerSteps(page: Page, title = "Révisions du jour") {
  const reviews = page.getByRole("region", { name: title });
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
  await reloadFormat(page);
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.getByRole("button", { name: "Passer à la carte" }).click();
  await answerSteps(page);
  await page.getByRole("button", { name: "Suivant" }).click();
}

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
  "Défi éclair": ["Repartie", "Défi mélangé"],
  Joute: ["Repartie", "Joute"],
  Carnet: ["Repartie", "Carnet"],
  "Prise de parole": ["Structuration", /^Niveau 1/, /^PREP/, "Prise de parole"],
  "Production libre": [
    "Vocabulaire",
    /^Niveau 1/,
    /^S'entraîner sur ce niveau/,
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
  const spoken = page.getByRole("button", { name: "Plutôt écrire" });
  const written = page.getByRole("button", { name: "Plutôt parler" });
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

/**
 * Introduces "reformuler", the first technique, through its lesson and recognition (ADR 0022). The
 * app must already be open; both work offline.
 */
export async function introduceTechnique(page: Page, at: string) {
  await page.clock.setFixedTime(new Date(at));
  await page.reload();
  await openPaths(page);
  for (const name of [/^Repartie/, /^Niveau 1/, /^Reformuler/]) {
    await page.getByRole("button", { name }).click();
  }
  await page.getByRole("button", { name: "Découvrir", exact: true }).click();
  const next = page.getByRole("button", { name: "Continuer", exact: true });
  await next.click();
  await next.click();
  for (const option of [
    "« Tu en as assez de m'attendre, c'est ça ? »",
    "« Tu aurais aimé qu'on les regarde ensemble ? »",
    "Elle redit à sa manière ce que ta sœur attend.",
    "« Les cartons vous gênent pour passer, c'est ça ? »",
  ]) {
    await page.getByRole("button", { name: option }).click();
    await next.click();
  }
  // Discovery is saved once the third step shows, or says that it needs the network.
  const third = /Réponds avec la technique|Cette étape demande le réseau/;
  await expect(page.getByRole("heading", { name: third })).toBeVisible();
  await leaveExercise(page);
}

/** Introduces "métaphore" through its lesson and recognition, the path open; both work offline. */
export async function introduceFigure(page: Page, at: string) {
  await page.clock.setFixedTime(new Date(at));
  await page.reload();
  await openPaths(page);
  for (const name of [/^Figures de style/, /^Niveau 1/, /^S'entraîner sur ce niveau/]) {
    await page.getByRole("button", { name }).click();
  }
  await page.getByRole("button", { name: "Découvrir", exact: true }).click();
  const next = page.getByRole("button", { name: "Continuer", exact: true });
  await next.click();
  await next.click();
  for (const option of [
    "Ce voisin, c'est un vrai renard.",
    "Elle déborde d'énergie.",
    "La boulangerie, ce matin, c'était une ruche.",
    "Il est presque vide.",
  ]) {
    await page.getByRole("button", { name: option }).click();
    await next.click();
  }
  const third = /Une phrase\. Figure|Cette étape demande le réseau/;
  await expect(page.getByRole("heading", { name: third })).toBeVisible();
  await leaveExercise(page);
}

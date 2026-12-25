import { expect, type Page, test } from "@playwright/test";

import { openFormat, writeAnswers } from "./framework.ts";

// T9.2 (design.md section 3): the movement never holds back the chrono or the typing, and
// "Reduce motion" stops all of it. Nothing is evaluated here: the request is left unanswered.
const running = (page: Page) => page.evaluate(() => document.getAnimations().length);

async function open(page: Page) {
  await page.route("**/evaluate", () => undefined);
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await expect(page.getByRole("button", { name: "Commencer la séance" })).toBeVisible();
}

async function startDrill(page: Page) {
  await openFormat(page, "Défi éclair");
  await writeAnswers(page);
  await page.getByRole("button", { name: "Lancer le défi" }).click();
}

test("the chrono runs and the field takes the answer while the line appears", async ({ page }) => {
  await open(page);
  expect(await running(page)).toBeGreaterThan(0);
  await startDrill(page);
  await expect(page.getByRole("timer")).toBeVisible();
  const field = page.getByRole("textbox", { name: "Ta réponse" });
  await expect(field).toBeFocused();
  await field.fill("Tu parles de quel délai ?");
  await expect(field).toHaveValue("Tu parles de quel délai ?");

  // The last five seconds beat.
  await expect(page.locator(".chrono-late .timer")).toHaveCSS("animation-name", "beat", {
    timeout: 30_000,
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing moves, on the views, the drill or the feedback", async ({ page }) => {
    await open(page);
    expect(await running(page)).toBe(0);
    for (const tab of ["Parcours", "Progression", "Réglages", "Accueil"]) {
      await page.getByRole("button", { name: tab, exact: true }).click();
      expect(await running(page), tab).toBe(0);
    }
    await startDrill(page);
    expect(await running(page), "drill").toBe(0);
    await expect(page.locator(".chrono-late")).toBeVisible({ timeout: 30_000 });
    expect(await running(page), "last seconds").toBe(0);
    await page.getByRole("textbox", { name: "Ta réponse" }).fill("Tu parles de quel délai ?");
    await page.getByRole("button", { name: "Valider" }).click();
    await page.getByRole("button", { name: "Voir mon retour" }).click();
    await expect(page.getByRole("heading", { name: "Ton retour" })).toBeVisible();
    // The loading spinner included.
    expect(await running(page), "feedback").toBe(0);
  });
});

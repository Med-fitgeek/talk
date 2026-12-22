import { expect, test } from "@playwright/test";

import { PREP_SHIPPED } from "./framework.ts";

// T2.2b (F-22, F-02): every unlocked technique can be read without network.
test("the technique catalogue opens offline, in the roadmap order", async ({ page, context }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  // The notice closes once the profile is stored: reloading before that would bring it back.
  await expect(page.getByRole("button", { name: "Techniques" })).toBeVisible();
  await expect(page.getByText(/prête à fonctionner hors-ligne/)).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Techniques" }).click();

  const level1 = page.getByRole("region", { name: "Niveau 1" });
  await expect(level1.getByRole("button")).toHaveCount(5);
  await expect(level1.getByRole("button").first()).toContainText("Reformuler");
  await level1.getByRole("button", { name: /Silence assumé/ }).click();
  await expect(page.getByRole("article", { name: "Silence assumé" })).toContainText(
    "Marquer une pause volontaire",
  );

  // F-30: the frameworks have their own section of the same page, PREP once validated.
  await page.getByRole("button", { name: "Retour aux techniques" }).click();
  const frameworks = page.getByRole("region", { name: "Cadres" });
  if (!PREP_SHIPPED) {
    await expect(frameworks).toContainText("Aucun cadre débloqué");
    return;
  }
  await frameworks.getByRole("button", { name: /PREP/ }).click();
  const sheet = page.getByRole("article", { name: "PREP" });
  await expect(sheet).toContainText("Votre réponse ou votre position");
  await expect(sheet).toContainText("Faut-il passer les réunions d'équipe à 30 minutes ?");
});

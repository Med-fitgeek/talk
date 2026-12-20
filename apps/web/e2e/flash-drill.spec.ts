import { expect, test } from "@playwright/test";

// T1.5, F-20: a written flash drill on the built app, with the embedded corpus.
test("a written flash drill runs from the situation to the measured answer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "À l'écrit" }).check();
  await page.getByRole("button", { name: "Lancer le drill" }).click();

  await expect(page.getByRole("timer")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Ta réponse" })
    .fill("Je reformule : tu parles du délai ?");
  await page.getByRole("button", { name: "Valider" }).click();

  await expect(page.getByRole("heading", { name: "Résultat du drill" })).toBeVisible();
  await expect(page.getByText("Je reformule : tu parles du délai ?")).toBeVisible();
  await expect(page.getByText("Délai avant de répondre")).toBeVisible();
});

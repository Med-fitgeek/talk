import { expect, test } from "@playwright/test";

// T4.4 (F-55, F-56): the progress and the history are read from the device, offline too.
test("the progress and the history are readable offline", async ({ page, context }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await expect(page.getByText("L'app est prête à fonctionner hors-ligne.")).toBeVisible();
  // The tabs show once the acknowledgement is stored: a reload before that asks for it again.
  await expect(page.getByRole("button", { name: "Progression" })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Progression" }).click();
  await expect(page.getByRole("heading", { name: "Régularité" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Comparaison des tests" })).toBeVisible();
  await page.getByRole("button", { name: "Historique" }).click();
  await expect(page.getByText("Aucune réponse pour l'instant.")).toBeVisible();
});

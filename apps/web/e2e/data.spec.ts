import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

// T4.5 (F-04): a real download, taken back after erasing everything.
test("an export survives erasing everything, then importing it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await page.getByRole("button", { name: "Réglages" }).click();
  // The radio is checked once the profile is stored, after the click.
  await page.getByRole("radio", { name: "15 minutes" }).click();
  await expect(page.getByRole("radio", { name: "15 minutes" })).toBeChecked();

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter mes données" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^talk-export-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();
  expect(JSON.parse(readFileSync(file, "utf8"))).toMatchObject({ formatVersion: 1 });

  await page.getByRole("button", { name: "Tout effacer" }).click();
  await page.getByRole("button", { name: "Effacer définitivement" }).click();
  // Back to the first launch.
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await page.getByRole("button", { name: "Réglages" }).click();
  await expect(page.getByRole("radio", { name: "10 minutes" })).toBeChecked();

  await page.getByLabel("Importer un fichier").setInputFiles(file);
  await page.getByRole("button", { name: "Remplacer mes données" }).click();
  await page.getByRole("button", { name: "Réglages" }).click();
  await expect(page.getByRole("radio", { name: "15 minutes" })).toBeChecked();
});

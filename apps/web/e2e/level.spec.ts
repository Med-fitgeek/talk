import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { fakeEvaluate, history, importFile } from "./fakes.ts";
import { openFree } from "./framework.ts";

// T5.5b (F-24): level 2 opens by its rule. The history is imported, the last drill is played, and
// /evaluate is answered here: e2e runs must not spend API credit.
test.use({ viewport: { width: 375, height: 812 } });

const SHOTS = process.env["SHOTS_DIR"];

test("level 2 opens after the tenth graded drill, and survives export and import", async ({
  page,
}) => {
  await fakeEvaluate(page);
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await importFile(page, JSON.stringify(history()));

  await page.getByRole("button", { name: "Progression" }).click();
  await expect(page.getByRole("heading", { name: "Repartie : niveau 1" })).toBeVisible();
  await expect(page.getByText("(9 sur 10)")).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/level-1.png` });

  await openFree(page, "Drill éclair");
  await page.getByRole("button", { name: "Lancer le drill" }).click();
  await page.getByRole("textbox", { name: "Ta réponse" }).fill("Sur quel dossier ?");
  await page.getByRole("button", { name: "Valider" }).click();

  const opened = page.getByRole("status").filter({ hasText: "Niveau 2 de repartie ouvert" });
  await expect(opened).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/level-opened.png` });
  await opened.getByRole("button", { name: "Compris" }).click();
  await expect(opened).toBeHidden();

  // The chrono, the techniques and what is left to do follow the level.
  await openFree(page, "Drill éclair");
  await expect(page.getByText("moins de 15 secondes")).toBeVisible();
  await page.getByRole("button", { name: "Techniques" }).click();
  await expect(page.getByRole("button", { name: /Recadrer/ })).toBeVisible();
  await page.getByRole("button", { name: "Progression" }).click();
  await expect(page.getByRole("heading", { name: "Repartie : niveau 2" })).toBeVisible();
  await expect(page.getByText("Joutes terminées : 0 sur 3")).toBeVisible();
  // The fast drills of level 1 do not count towards level 3.
  await expect(page.getByText("pas encore mesuré (0 sur 10)")).toBeVisible();
  await expect(page.getByText("depuis l'ouverture de ce niveau")).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/level-2.png` });

  await page.getByRole("button", { name: "Réglages" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter mes données" }).click();
  const exported = readFileSync(await (await download).path(), "utf8");
  expect((JSON.parse(exported) as { profile: unknown }).profile).toMatchObject({
    levels: { repartie: 2 },
    seenRepartieLevel: 2,
    repartieLevelSince: { $date: expect.stringMatching(/^20/) as unknown },
  });
  await importFile(page, exported);
  await page.getByRole("button", { name: "Progression" }).click();
  await expect(page.getByRole("heading", { name: "Repartie : niveau 2" })).toBeVisible();
});

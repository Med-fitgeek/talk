import { readFile } from "node:fs/promises";

import { type Page, expect, test } from "@playwright/test";

import { history, importFile } from "./fakes.ts";

// T11.5 (F-45): progress from before the new method is erased only once the learner confirms.
test.use({ viewport: { width: 375, height: 812 } });

/** Records of one table, read from the device. */
const stored = (page: Page, table: string) =>
  page.evaluate(
    (name) =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open("talk");
        open.onerror = () => {
          reject(new Error("cannot open the database"));
        };
        open.onsuccess = () => {
          const all = open.result.transaction(name).objectStore(name).getAll();
          all.onsuccess = () => {
            open.result.close();
            resolve(all.result as unknown[]);
          };
        };
      }),
    table,
  );

const announced = (page: Page) => page.getByRole("heading", { name: "Une nouvelle méthode" });

test("the reset is announced, offers the export and erases only once confirmed", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  const old = history();
  delete (old.profile as { method?: number }).method;
  await importFile(page, JSON.stringify(old));

  await expect(announced(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Réglages" })).toHaveCount(0);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter mes données" }).click();
  const file = JSON.parse(await readFile(await (await download).path(), "utf8")) as {
    attempts: unknown[];
  };
  expect(file.attempts).toHaveLength(9);

  // Leaving, or cancelling, erases nothing.
  await page.reload();
  await expect(announced(page)).toBeVisible();
  await page.getByRole("button", { name: "Repartir de zéro" }).click();
  await page.getByRole("button", { name: "Annuler" }).click();
  expect(await stored(page, "attempts")).toHaveLength(9);
  expect(await stored(page, "reviewStates")).toHaveLength(5);

  await page.getByRole("button", { name: "Repartir de zéro" }).click();
  await page.getByRole("button", { name: "Effacer ma progression" }).click();
  await expect(page.getByRole("button", { name: "Commencer la session" })).toBeVisible();
  expect(await stored(page, "attempts")).toHaveLength(0);
  expect(await stored(page, "reviewStates")).toHaveLength(0);
  expect(await stored(page, "profiles")).toMatchObject([{ defaultAnswerMode: "text", method: 2 }]);

  await page.reload();
  await expect(page.getByRole("button", { name: "Commencer la session" })).toBeVisible();
  await expect(announced(page)).toHaveCount(0);
});

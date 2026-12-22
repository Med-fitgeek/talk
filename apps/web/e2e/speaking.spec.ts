import { expect, test } from "@playwright/test";

import { introducePrep } from "./framework.ts";

// T3.2a (F-31): the speaking exercise opens once PREP was presented, and a written talk runs
// without network. Recording aloud needs /transcribe, covered by the unit tests.
test.use({ viewport: { width: 375, height: 812 } });

test("a written talk is recorded once PREP was presented, offline", async ({ page, context }) => {
  await page.clock.setFixedTime(new Date("2026-12-23T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await expect(page.getByText(/prête à fonctionner hors-ligne/)).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  const speaking = page.getByRole("region", { name: "Prise de parole" });
  await expect(speaking).toContainText("Disponible dès que le cadre PREP");
  await introducePrep(page, "2026-12-23T09:00:00Z");
  await context.setOffline(true);

  await expect(speaking).toContainText("Objectif : structurer ta réponse avec PREP");
  await speaking.getByRole("button", { name: "Lancer la prise de parole" }).click();
  await speaking.getByRole("textbox", { name: "Ta prise de parole" }).fill("Oui. Parce que.");
  await speaking.getByRole("button", { name: "Enregistrer" }).click();
  await expect(speaking.getByRole("status")).toContainText("Prise de parole enregistrée.");

  const talks = await page.evaluate(
    () =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open("talk");
        open.onerror = () => {
          reject(new Error("IndexedDB did not open"));
        };
        open.onsuccess = () => {
          const all = open.result.transaction("attempts").objectStore("attempts").getAll();
          all.onsuccess = () => {
            open.result.close();
            resolve(all.result);
          };
        };
      }),
  );
  expect(talks).toHaveLength(1);
  expect(talks[0]).toMatchObject({
    exerciseType: "speaking",
    answerText: "Oui. Parce que.",
    evaluation: null,
    metrics: { targetMs: 180_000 },
  });
});

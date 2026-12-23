import { expect, test } from "@playwright/test";

import { introducePrep } from "./framework.ts";

// T2.4a (F-40): the word cards, on the validated corpus. A technique is introduced the first day,
// the first word the next.
test.use({ viewport: { width: 375, height: 812 } });

test("a word is introduced on the second day and reviewed both ways", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-21T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  // The notice closes once the profile is stored: reloading before that would bring it back.
  await expect(page.getByRole("button", { name: "Techniques" })).toBeVisible();
  await introducePrep(page, "2026-12-20T08:00:00Z");
  await page.clock.setFixedTime(new Date("2026-12-21T08:00:00Z"));
  await page.reload();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.getByRole("button", { name: "Passer à la carte" }).click();
  await page
    .getByRole("group", { name: /Quelle technique/ })
    .getByRole("button", { name: "Reformuler" })
    .click();
  await page.getByRole("button", { name: "Suivant" }).click();

  await page.clock.setFixedTime(new Date("2026-12-22T09:00:00Z"));
  await page.reload();
  // The technique rightly recognised yesterday is not due yet (FSRS).
  await page.getByRole("button", { name: "Commencer" }).click();

  const reviews = page.getByRole("region", { name: "Révisions du jour" });
  await expect(reviews.getByText("Nouveau mot")).toBeVisible();
  const word = await reviews.getByRole("heading", { level: 3 }).innerText();
  await reviews.getByRole("button", { name: "Passer aux cartes" }).click();
  await reviews.getByRole("textbox", { name: "Ton mot" }).fill(word.toUpperCase());
  await reviews.getByRole("textbox", { name: "Ton mot" }).press("Enter");
  await expect(reviews.getByRole("status")).toHaveText("Juste.");
  await reviews.getByRole("button", { name: "Suivant" }).click();
  await reviews.getByRole("textbox", { name: "Ton explication" }).fill("Avec mes mots.");
  await reviews.getByRole("button", { name: "Voir la définition" }).click();
  await reviews.getByRole("button", { name: "Réussi" }).click();
  await expect(reviews.getByText("Révisions terminées pour aujourd'hui.")).toBeVisible();

  // T4.1a: each card answered is a line of the review log (PREP, the technique, the two word cards
  // at least).
  const lines = () =>
    page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const request = indexedDB.open("talk");
          request.onsuccess = () => {
            const db = request.result;
            const all = db.transaction("reviewLogs").objectStore("reviewLogs").count();
            all.onsuccess = () => {
              db.close();
              resolve(all.result);
            };
          };
        }),
    );
  await expect.poll(lines).toBeGreaterThanOrEqual(3);
});

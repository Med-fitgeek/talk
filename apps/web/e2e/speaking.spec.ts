import { expect, test } from "@playwright/test";

import { chooseFormat, introducePrep, openFormat, openPaths, writeAnswers } from "./framework.ts";

// T3.2a (F-31): the speaking exercise opens once PREP was presented, and a written talk runs
// without network. Recording aloud needs /transcribe, covered by the unit tests.
test.use({ viewport: { width: 375, height: 812 } });

test("a written talk is recorded once PREP was presented, offline", async ({ page, context }) => {
  await page.clock.setFixedTime(new Date("2026-12-23T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await openFormat(page);
  await expect(page.getByText(/prête à fonctionner hors-ligne/)).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  // T6.3c: the step's talk waits for the framework to be discovered.
  await openPaths(page);
  await page.getByRole("button", { name: "Structuration" }).click();
  await page.getByRole("button", { name: /^Niveau 1/ }).click();
  await page.getByRole("button", { name: /^PREP/ }).click();
  await expect(page.getByRole("button", { name: "Prise de parole" })).toBeDisabled();
  const speaking = page.getByRole("region", { name: "Prise de parole" });
  await introducePrep(page, "2026-12-23T09:00:00Z");
  await chooseFormat(page, "Prise de parole");
  await context.setOffline(true);

  await expect(speaking).toContainText("Objectif : structurer ta réponse avec PREP");
  await speaking.getByRole("button", { name: "Lancer la prise de parole" }).click();
  await speaking.getByRole("textbox", { name: "Ta prise de parole" }).fill("Oui. Parce que.");
  await speaking.getByRole("button", { name: "Valider" }).click();
  await expect(speaking.getByText("Prise de parole enregistrée.")).toBeVisible();
  await speaking.getByRole("button", { name: "Voir mon retour" }).click();
  await expect(speaking.getByRole("status")).toContainText("demande une connexion réseau");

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

// T3.2b (F-60): /evaluate is answered here, e2e runs must not spend API credit.
test("a talk gets its feedback step by step", async ({ page }) => {
  const grade = { score: 2, justification: "Note de test." };
  const done = {
    evaluation: {
      rubricVersion: "structuration-v1",
      criteria: { cadre: grade, clarte: grade, appuis: grade, enchainements: grade },
      concision: grade,
      breakdown: { point: "Oui.", raison: "Parce que.", exemple: null, "point-final": null },
      improvement: "Ajoute un exemple.",
      restructured: "Oui, parce que.",
      privacyFlag: false,
    },
    promptVersion: "structuration-evaluate@1",
    rubricVersion: "structuration-v1",
    model: "claude-sonnet-5-5",
  };
  await page.route("**/evaluate", (route) =>
    route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
      body: `event: done\ndata: ${JSON.stringify(done)}\n\n`,
    }),
  );
  await page.clock.setFixedTime(new Date("2026-12-23T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await openFormat(page);
  await introducePrep(page, "2026-12-23T09:00:00Z");

  await chooseFormat(page, "Prise de parole");
  const speaking = page.getByRole("region", { name: "Prise de parole" });
  await writeAnswers(page);
  await speaking.getByRole("button", { name: "Lancer la prise de parole" }).click();
  await speaking.getByRole("textbox", { name: "Ta prise de parole" }).fill("Oui. Parce que.");
  await speaking.getByRole("button", { name: "Valider" }).click();
  await speaking.getByRole("button", { name: "Voir mon retour" }).click();

  await speaking.getByText("Ta réponse selon PREP").click();
  await expect(speaking.getByText("« Parce que. »")).toBeVisible();
  await expect(speaking.getByText("Absente")).toHaveCount(2);
  await expect(speaking.getByText("Ajoute un exemple.")).toBeVisible();
  await expect(speaking.getByText("Cadre PREP suivi.")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

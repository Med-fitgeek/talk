import { type Page, expect, test } from "@playwright/test";

import {
  introducePrep,
  chooseFormat,
  openFormat,
  reloadFormat,
  writeAnswers,
} from "./framework.ts";

// T2.4b (F-41): a word seen in review, produced on two different days, becomes acquired.
// /evaluate is answered here: e2e runs must not spend API credit.
test.use({ viewport: { width: 375, height: 812 } });

const evaluation = {
  rubricVersion: "production-v1",
  criteria: {
    exactitude: { score: 3, justification: "Sens juste." },
    naturel: { score: 3, justification: "Se dit telle quelle." },
    registre: { score: 2, justification: "Cohérent." },
  },
  correction: null,
  betterExample: "Un autre emploi.",
  privacyFlag: false,
};

async function stubEvaluate(page: Page) {
  const done = {
    evaluation,
    promptVersion: "production-evaluate@2",
    rubricVersion: "production-v1",
    model: "claude-sonnet-5-5",
  };
  await page.route("**/evaluate", (route) =>
    route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
      body: `event: done\ndata: ${JSON.stringify(done)}\n\n`,
    }),
  );
}

async function produce(page: Page) {
  await chooseFormat(page, "Production libre");
  const production = page.getByRole("region", { name: "Production libre" });
  await production.getByRole("button", { name: "Produire une phrase" }).click();
  await writeAnswers(page);
  await production.getByRole("textbox", { name: "Ta phrase" }).fill("Une phrase à moi.");
  await production.getByRole("button", { name: "Faire évaluer" }).click();
  await production.getByRole("button", { name: "Voir mon retour" }).click();
  return production;
}

test("a word is acquired after two valid productions on different days", async ({ page }) => {
  await stubEvaluate(page);
  await page.clock.setFixedTime(new Date("2026-12-21T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await openFormat(page);
  await introducePrep(page, "2026-12-20T08:00:00Z");
  await page.clock.setFixedTime(new Date("2026-12-21T08:00:00Z"));
  await reloadFormat(page);
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.getByRole("button", { name: "Passer à la carte" }).click();
  await page
    .getByRole("group", { name: /Quelle technique/ })
    .getByRole("button", { name: "Demander une précision" })
    .click();
  await page.getByRole("button", { name: "Suivant" }).click();

  // The next day, the first word is introduced; only then can it be produced.
  await page.clock.setFixedTime(new Date("2026-12-22T09:00:00Z"));
  await reloadFormat(page);
  await page.getByRole("button", { name: "Commencer" }).click();
  const reviews = page.getByRole("region", { name: "Révisions du jour" });
  const word = await reviews.getByRole("heading", { level: 3 }).innerText();
  await reviews.getByRole("button", { name: "Passer aux cartes" }).click();
  await reviews.getByRole("textbox", { name: "Ton mot" }).fill(word);
  await reviews.getByRole("textbox", { name: "Ton mot" }).press("Enter");

  let production = await produce(page);
  await expect(production.getByText(/Emploi validé\. Deux emplois/)).toBeVisible();
  await production.getByRole("button", { name: "Autre production" }).click();
  // A second use the same day could not count.
  await expect(production.getByText(/Rien à produire/)).toBeVisible();

  await page.clock.setFixedTime(new Date("2026-12-23T09:00:00Z"));
  await reloadFormat(page);
  production = await produce(page);
  await expect(production.getByText(`« ${word} » est acquis.`)).toBeVisible();
});

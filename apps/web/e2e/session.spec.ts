import { writeAnswers } from "./framework.ts";
import { type Page, expect, test } from "@playwright/test";

// T4.1b (F-50): a whole daily session, interrupted and resumed, on a phone-sized screen.
// /evaluate is answered here: e2e runs must not spend API credit.
test.use({ viewport: { width: 375, height: 812 } });

const evaluation = {
  rubricVersion: "repartie-v1",
  criteria: {
    pertinence: { score: 3, justification: "Répond à l'enjeu." },
    ton: { score: 2, justification: "Courtois." },
    concision: { score: 1, justification: "Un peu long." },
    effet: { score: 2, justification: "Désamorce." },
  },
  detectedTechniques: [],
  improvement: "Coupe la justification.",
  modelAnswers: [
    { technique: "technique.reformuler", text: "Tu parles de quel délai ?" },
    { technique: "technique.reformuler", text: "Lequel ?" },
  ],
  privacyFlag: false,
};

async function noOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function drill(page: Page, number: number) {
  await expect(page.getByText(`Repartie : ${String(number)} sur 4`)).toBeVisible();
  await writeAnswers(page);
  await page.getByRole("button", { name: "Lancer le défi" }).click();
  await page.getByRole("textbox", { name: "Ta réponse" }).fill("Tu parles de quel délai ?");
  await page.getByRole("button", { name: "Valider" }).click();
  await page.getByRole("button", { name: "Voir mon retour" }).click();
  await expect(page.getByText("Coupe la justification.")).toBeVisible();
  await noOverflow(page);
  await page.getByRole("button", { name: "Continuer" }).click();
}

test("a daily session runs to its closing, and resumes after an interruption", async ({ page }) => {
  await page.route("**/evaluate", (route) =>
    route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
      body: `event: done\ndata: ${JSON.stringify({
        evaluation,
        promptVersion: "repartie-evaluate@2",
        rubricVersion: "repartie-v1",
        model: "claude-sonnet-5-5",
      })}\n\n`,
    }),
  );
  await page.clock.setFixedTime(new Date("2026-12-23T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await noOverflow(page);

  // First day: the warm-up introduces one notion, then the drills.
  await page.getByRole("button", { name: "Commencer la séance" }).click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.getByRole("button", { name: "Passer à la carte" }).click();
  const reviews = page.getByRole("region", { name: "Échauffement" });
  const steps = reviews.getByRole("textbox", { name: "Étape 1" });
  const choices = reviews.getByRole("group", { name: /Quelle technique/ });
  await expect(steps.or(choices).first()).toBeVisible();
  if (await steps.isVisible()) await reviews.getByRole("button", { name: "Valider" }).click();
  else await choices.getByRole("button").first().click();
  await reviews.getByRole("button", { name: "Suivant" }).click();
  await reviews.getByRole("button", { name: "Continuer" }).click();
  await drill(page, 1);

  // Closed and opened again: the session is where it was.
  await page.reload();
  await page.getByText("Voir le détail").click();
  await expect(page.getByText("1 sur 4")).toBeVisible();
  await noOverflow(page);
  await page.getByRole("button", { name: "Reprendre la séance" }).click();
  for (const number of [2, 3, 4]) await drill(page, number);

  await expect(page.getByRole("heading", { name: "Séance terminée" })).toBeVisible();
  await expect(page.getByText("4 défis éclairs")).toBeVisible();
  await expect(page.getByText("Pertinence (repartie)")).toBeVisible();
  await expect(page.getByText("Concision (repartie)")).toBeVisible();
  await expect(page.getByText("Coupe la justification.")).toBeVisible();
  await noOverflow(page);

  // One daily session a day.
  await page.reload();
  await expect(page.getByRole("heading", { name: "C'est fait pour aujourd'hui" })).toBeVisible();
  await page.getByRole("button", { name: /^Résumé de la séance/ }).click();
  await expect(page.getByText("4 défis éclairs")).toBeVisible();
});

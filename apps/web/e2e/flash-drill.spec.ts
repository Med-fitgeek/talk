import { expect, test } from "@playwright/test";

import { openFormat, writeAnswers } from "./framework.ts";

// T1.5, T1.6 and T1.7 (F-20, F-60, F-05): a written flash drill on the built app, with the embedded corpus,
// up to the streamed feedback. /evaluate is answered here: the build points at the deployed
// Worker, and e2e runs must not spend API credit.
const evaluation = {
  rubricVersion: "repartie-v1",
  criteria: {
    pertinence: { score: 2, justification: "Répond à l'enjeu." },
    ton: { score: 3, justification: "Ferme et courtois." },
    concision: { score: 3, justification: "Une phrase." },
    effet: { score: 2, justification: "Désamorce." },
  },
  detectedTechniques: ["technique.reformuler"],
  improvement: "Ajoute une échéance.",
  modelAnswers: [
    { technique: "technique.reformuler", text: "Tu parles de quel délai ?" },
    { technique: "technique.conceder-puis-contrer", text: "C'est vrai, et voici le plan." },
  ],
  privacyFlag: false,
};

function sse(events: [string, unknown][]): string {
  return events.map(([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`).join("");
}

test("a written flash drill runs from the situation to the streamed feedback", async ({ page }) => {
  const json = JSON.stringify(evaluation);
  await page.route("**/evaluate", (route) =>
    route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
      body: sse([
        ["delta", { text: json.slice(0, 80) }],
        ["delta", { text: json.slice(80) }],
        [
          "done",
          {
            evaluation,
            promptVersion: "repartie-evaluate@2",
            rubricVersion: "repartie-v1",
            model: "claude-sonnet-5-5",
          },
        ],
      ]),
    }),
  );

  await page.goto("/");
  // F-05: first use opens on the privacy notice.
  await expect(page.getByRole("heading", { name: "Avant de commencer" })).toBeVisible();
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await openFormat(page, "Drill éclair");
  await writeAnswers(page);
  // ADR 0014: the context is read without a chrono; the line waits for the start.
  await expect(page.getByText("Contexte :")).toBeVisible();
  await expect(page.locator(".their-line")).toHaveCount(0);
  await expect(page.getByRole("timer")).toHaveCount(0);
  await page.getByRole("button", { name: "Lancer le drill" }).click();

  await expect(page.locator(".their-line")).toBeVisible();
  await expect(page.getByRole("timer")).toBeVisible();
  // design.md: the other's line is an italic quote, smaller while typing, then 27px.
  await expect(page.locator(".their-line")).toHaveCSS("font-style", "italic");
  await expect(page.locator(".their-line")).toHaveCSS("font-size", "24px");
  await page
    .getByRole("textbox", { name: "Ta réponse" })
    .fill("Je reformule : tu parles du délai ?");
  await page.getByRole("button", { name: "Valider" }).click();

  await expect(page.getByRole("heading", { name: "Auto-évaluation (facultative)" })).toBeVisible();
  await page.getByRole("button", { name: "Passer" }).click();

  await expect(page.getByRole("heading", { name: "Feedback" })).toBeVisible();
  await expect(page.getByText("Je reformule : tu parles du délai ?")).toBeVisible();
  await expect(page.locator(".their-line")).toHaveCSS("font-size", "27px");
  await expect(page.locator(".model-answers p").first()).toHaveCSS("font-style", "italic");
  await page.getByText("Pourquoi ces notes").click();
  await expect(page.getByText("Ferme et courtois.")).toBeVisible();
  await expect(page.getByText("Tu parles de quel délai ?")).toBeVisible();
  await expect(page.locator("p", { hasText: "Techniques repérées" })).toContainText("Reformuler");
});

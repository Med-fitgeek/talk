import { writeAnswers } from "./framework.ts";
import { expect, test } from "@playwright/test";

// T4.3b (F-54, ADR 0012): the start test is offered on the home screen and resumes where it was
// left. Nothing is evaluated before its end, so no API call is made.
test("an interrupted start test resumes at the next question", async ({ page }) => {
  let evaluations = 0;
  await page.route("**/evaluate", (route) => {
    evaluations += 1;
    return route.abort();
  });
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await page.getByRole("button", { name: "Faire le test de départ" }).click();
  await writeAnswers(page);
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page.getByText("Question 1 sur 27")).toBeVisible();

  await page.getByRole("button", { name: "Lancer le drill" }).click();
  await page.getByRole("textbox", { name: "Ta réponse" }).fill("Je comprends, voyons ça.");
  await page.getByRole("button", { name: "Valider" }).click();
  await expect(page.getByText("Question 2 sur 27")).toBeVisible();
  // No feedback during the test.
  await expect(page.getByText("Auto-évaluation")).toHaveCount(0);

  await page.reload();
  await page.getByRole("button", { name: "Reprendre le test" }).click();
  await expect(page.getByText("Question 2 sur 27")).toBeVisible();
  expect(evaluations).toBe(0);
});

// The milestone 5 journey in writing, on the built app: joute, notebook with the network, level 2
// opening, then an evaluation marked unfair and exported (T5.6, F-62).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { fakeEvaluate, fakeJoute, fakeNotebook, history, importFile } from "./fakes.ts";
import { leaveExercise, openFormat, writeAnswers } from "./framework.ts";

test.use({ viewport: { width: 375, height: 812 } });

const SHOTS = process.env["SHOTS_DIR"];

test("joute, notebook, level 2 and a disputed evaluation, all in writing", async ({
  page,
}, testInfo) => {
  await fakeEvaluate(page);
  await fakeJoute(page);
  // Four joute turns each wait for their reading delay (ADR 0014).
  test.slow();
  await fakeNotebook(page);
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await importFile(page, JSON.stringify(history()));
  const send = async (text: string) => {
    await page.getByRole("textbox", { name: "Ta réponse" }).fill(text);
    await page.getByRole("button", { name: "Valider" }).click();
  };

  // Joute: four written turns, one debrief, one turn marked.
  await openFormat(page, "Joute");
  await writeAnswers(page);
  await page.getByRole("button", { name: "Lancer la joute" }).click();
  for (const turn of [1, 2, 3, 4]) {
    await expect(page.getByRole("heading", { name: `Tour ${String(turn)} sur 4` })).toBeVisible();
    await send(`Ma réponse ${String(turn)}.`);
  }
  const second = page.getByRole("region", { name: "Tour 2 sur 4" });
  await second.locator("summary").first().click();
  await second.getByRole("button", { name: "Injuste" }).click();
  await expect(second.getByRole("button", { name: "Injuste" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Notebook: a fictitious situation anonymized and turned into drills.
  await openFormat(page, "Carnet");
  await page.getByRole("button", { name: "Noter une situation" }).click();
  await page.getByLabel(/Le contexte/).fill("Point d'équipe fictif.");
  await page.getByLabel(/La phrase de l'autre/).fill("Tu as encore oublié ?");
  await page.getByRole("button", { name: "Anonymiser" }).click();
  await page.getByRole("button", { name: "Valider et créer les défis" }).click();
  await expect(page.locator("details.attempt")).toHaveCount(1);

  // The tenth graded drill opens level 2; its evaluation is marked on the feedback.
  // Only a drill on a corpus situation counts, and the notebook's variants are now in the draw,
  // after the corpus: drawing the first one keeps the journey the same on every run.
  await page.evaluate(() => {
    Math.random = () => 0;
  });
  await openFormat(page, "Défi éclair");
  await expect(page.getByText("Scène fictive")).toHaveCount(0);
  await page.getByRole("button", { name: "Lancer le défi" }).click();
  await send("Sur quel dossier ?");
  await page.getByRole("button", { name: "Voir mon retour" }).click();
  await page.getByRole("button", { name: "Injuste" }).click();
  const opened = page.getByRole("status").filter({ hasText: "Niveau 2 de repartie ouvert" });
  // Said on "Aujourd'hui" only, never over an exercise.
  await expect(opened).toBeHidden();
  await leaveExercise(page);
  await page.getByRole("button", { name: "Accueil" }).click();
  await expect(opened).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/m5-feedback.png`, fullPage: true });
  await opened.getByRole("button", { name: "Compris" }).click();

  // History: the mark is there, and can be taken back and put again.
  await page.getByRole("button", { name: "Progression" }).click();
  await page.getByRole("button", { name: "Historique" }).click();
  await page.getByRole("region", { name: "Historique" }).locator("summary").first().click();
  const mark = page.locator("details[open]").getByRole("button", { name: "Injuste" });
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "false");
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/m5-historique.png`, fullPage: true });
  // The level stays open.
  await page.getByRole("button", { name: "Courbes" }).click();
  await expect(page.getByRole("heading", { name: "Repartie : niveau 2" })).toBeVisible();

  // Export: the two marked evaluations, which the draft script reads without copying a text.
  await page.getByRole("button", { name: "Réglages" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter les évaluations contestées" }).click();
  const path = testInfo.outputPath("contestations.json");
  await (await download).saveAs(path);
  const exported = JSON.parse(readFileSync(path, "utf8")) as {
    cases: { exerciseType: string }[];
  };
  expect(exported.cases.map((c) => c.exerciseType)).toEqual(["joute", "flash-drill"]);
  const drafts = execFileSync(
    process.execPath,
    ["../../packages/corpus/src/dispute-draft-cli.ts", path],
    { encoding: "utf8", env: { ...process.env, INIT_CWD: "" } },
  );
  expect(drafts).toContain("À RÉÉCRIRE");
  expect(drafts).not.toContain("Ma réponse");
  expect(drafts).not.toContain("Sur quel dossier");
});

import { type Page, expect, test } from "@playwright/test";

import {
  PREP_SHIPPED,
  answerSteps,
  chooseFormat,
  introduceFigure,
  introducePrep,
  introduceTechnique,
  leaveExercise,
  openFormat,
  reloadFormat,
} from "./framework.ts";

// T2.5 (F-02): in airplane mode, the installed app runs whole review sessions, and says what
// needs the network. No request can leave: the context is offline and /evaluate is not stubbed.
test.use({ viewport: { width: 375, height: 812 } });

async function openInstalled(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await openFormat(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/** Cards in the local database: reloading before the last write lands would lose it. */
function storedCards(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open("talk");
        open.onerror = () => {
          reject(new Error("IndexedDB did not open"));
        };
        open.onsuccess = () => {
          const count = open.result.transaction("reviewStates").objectStore("reviewStates").count();
          count.onsuccess = () => {
            open.result.close();
            resolve(count.result);
          };
        };
      }),
  );
}

/** Answers today's session to the end and returns the kinds of cards it went through. */
async function finishReviews(page: Page) {
  const reviews = page.getByRole("region", { name: "Révisions du jour" });
  const start = reviews.getByRole("button", { name: /^(Commencer|Passer à la carte|Passer aux)/ });
  const done = reviews.getByText("Révisions terminées pour aujourd'hui.");
  const word = reviews.getByRole("textbox", { name: "Ton mot" });
  const explanation = reviews.getByRole("textbox", { name: "Ton explication" });
  const technique = reviews.getByRole("group", { name: /Quelle technique/ });
  const figure = reviews.getByRole("group", { name: /Quelle figure/ });
  const next = reviews.getByRole("button", { name: "Suivant" });
  const steps = reviews.getByRole("textbox", { name: "Étape 1" });
  const seen: string[] = [];

  for (;;) {
    await expect(
      start.or(done).or(word).or(explanation).or(technique).or(figure).or(steps).first(),
    ).toBeVisible();
    if (await done.isVisible()) return seen;
    if (await start.isVisible()) {
      await start.click();
    } else if (await steps.isVisible()) {
      seen.push("framework-steps");
      await answerSteps(page);
      await next.click();
    } else if (await word.isVisible()) {
      const isPrecise = (await reviews.getByText(/entre crochets/).count()) > 0;
      seen.push(isPrecise ? "word-precise" : "word-typed");
      await word.fill("zzz");
      await word.press("Enter");
      await expect(reviews.getByRole("status")).toContainText("Non : c'était");
      await next.click();
    } else if (await explanation.isVisible()) {
      const isFigure = (await reviews.getByText(/Définis cette figure/).count()) > 0;
      seen.push(isFigure ? "figure-explained" : "word-explained");
      await explanation.fill("Avec mes mots.");
      await reviews.getByRole("button", { name: "Voir la définition" }).click();
      await reviews.getByRole("button", { name: "Réussi" }).click();
    } else {
      const choices = (await technique.isVisible()) ? technique : figure;
      seen.push(choices === technique ? "technique-choice" : "figure-choice");
      await choices.getByRole("button").first().click();
      await next.click();
    }
  }
}

test("whole review sessions run offline: techniques, words and figures", async ({
  page,
  context,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-21T08:00:00Z"));
  await openInstalled(page);
  await context.setOffline(true);
  // The frameworks come first: PREP, once validated, takes a day of its own before these.
  await introducePrep(page, "2026-12-20T09:00:00Z");
  const prepCards = PREP_SHIPPED ? 1 : 0;

  // A technique and a figure are learnt through their lessons, offline too; words in review.
  await introduceTechnique(page, "2026-12-21T09:00:00Z");
  await expect.poll(() => storedCards(page)).toBe(prepCards + 1);
  await introduceFigure(page, "2026-12-21T10:00:00Z");
  const days = [
    { at: "2026-12-22T09:00:00Z", cards: 5 },
    // Yesterday's word now has its "mot plus précis" card (F-40).
    { at: "2026-12-23T09:00:00Z", cards: 8 },
  ];
  for (const day of days) {
    await page.clock.setFixedTime(new Date(day.at));
    await reloadFormat(page);
    await finishReviews(page);
    await expect.poll(() => storedCards(page)).toBe(prepCards + day.cards);
  }

  // Weeks later everything is due.
  await page.clock.setFixedTime(new Date("2027-01-15T09:00:00Z"));
  await reloadFormat(page);
  const seen = await finishReviews(page);
  expect([...new Set(seen)].sort()).toEqual([
    "figure-choice",
    "figure-explained",
    ...(PREP_SHIPPED ? ["framework-steps"] : []),
    "technique-choice",
    "word-explained",
    "word-precise",
    "word-typed",
  ]);

  // Free production stays open: typing works, dictation and evaluation say they need the network.
  await chooseFormat(page, "Production libre");
  const production = page.getByRole("region", { name: "Production libre" });
  await production.getByRole("button", { name: "Produire une phrase" }).click();
  await expect(production.getByText(/La dictée demande une connexion réseau/)).toBeVisible();
  await production.getByRole("textbox", { name: "Ta phrase" }).fill("Une phrase à moi.");
  await production.getByRole("button", { name: "Faire évaluer" }).click();
  await production.getByRole("button", { name: "Voir mon retour" }).click();
  await expect(production.getByText(/L'évaluation demande une connexion réseau/)).toBeVisible();
});

test("offline, what needs the network says so", async ({ page, context }) => {
  await openInstalled(page);
  await context.setOffline(true);
  await reloadFormat(page);

  await leaveExercise(page);
  await page.getByRole("button", { name: "Réglages" }).click();
  for (const name of ["Rappel quotidien", "Test du micro"]) {
    await page.getByRole("heading", { name }).click();
  }
  await expect(page.getByText("La transcription demande une connexion réseau.")).toBeVisible();
  await expect(page.getByText("Régler le rappel demande une connexion réseau.")).toBeVisible();
  await openFormat(page, "Défi éclair");
  await expect(
    page.getByText("La réponse orale demande une connexion réseau pour la transcription."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Lancer le défi" }).click();
  await page.getByRole("textbox", { name: "Ta réponse" }).fill("Tu parles de quel délai ?");
  await page.getByRole("button", { name: "Valider" }).click();
  await page.getByRole("button", { name: "Voir mon retour" }).click();
  await expect(page.getByText(/L'évaluation demande une connexion réseau/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Défi suivant" })).toBeVisible();
});

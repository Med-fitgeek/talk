import { type Page, expect, test } from "@playwright/test";

import { sse } from "./fakes.ts";
import { writeAnswers } from "./framework.ts";

// T11.3 (F-44, ADR 0019): the whole path of a notion, on a phone-sized screen. /evaluate is
// answered here: e2e runs must not spend API credit.
test.use({ viewport: { width: 375, height: 812 } });

const grade = { score: 2, justification: "Note de test." };

interface Sent {
  exerciseType: string;
  topic?: string;
  imposedFigure?: { id: string };
  imposedTechniqueId?: string | null;
  timeLimitSeconds?: number | null;
}

async function fakeCorrections(page: Page) {
  const sent: Sent[] = [];
  await page.route("**/evaluate", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const request = route.request().postDataJSON() as Sent;
    sent.push(request);
    const reply = request.exerciseType === "flash-drill";
    return route.fulfill(
      sse({
        evaluation: reply
          ? {
              rubricVersion: "repartie-v1",
              criteria: {
                pertinence: grade,
                ton: grade,
                concision: grade,
                effet: grade,
                technique: grade,
              },
              detectedTechniques: [],
              improvement: "Garde une seule image.",
              modelAnswers: [
                { technique: "figure.metaphore", text: "Mon salon est un musée." },
                { technique: "figure.metaphore", text: "Réserve ta place." },
              ],
              privacyFlag: false,
            }
          : {
              rubricVersion: "production-v1",
              criteria: { exactitude: grade, naturel: grade, registre: grade },
              correction: null,
              betterExample: "Un autre emploi.",
              privacyFlag: false,
            },
        promptVersion: reply ? "repartie-evaluate@7" : "production-evaluate@4",
        rubricVersion: reply ? "repartie-v1" : "production-v1",
        model: "m",
      }),
    );
  });
  return sent;
}

async function noOverflow(page: Page) {
  // Polled: a screen slides in from the side, and overflows until it has landed.
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
}

/** The first colour of the halo, which the module of the screen picks (ADR 0021). */
const halo = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--c1").trim());

const next = (page: Page) => page.getByRole("button", { name: "Continuer", exact: true });

/** How far the path is stored: writing goes on after the screen has moved. */
const storedSteps = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open("talk");
        open.onerror = () => {
          reject(new Error("cannot open the database"));
        };
        open.onsuccess = () => {
          const all = open.result.transaction("notionPaths").objectStore("notionPaths").getAll();
          all.onsuccess = () => {
            const [path] = all.result as { done: number }[];
            open.result.close();
            resolve(path?.done ?? 0);
          };
        };
      }),
  );

async function openFigures(page: Page) {
  await page.getByRole("button", { name: "Parcours", exact: true }).click();
  await page.getByRole("button", { name: "Figures de style" }).click();
  await page.getByRole("button", { name: /^Niveau 1/ }).click();
  await page.getByRole("button", { name: "S'entraîner sur ce niveau" }).click();
}

async function open(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-26T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await openFigures(page);
  await page.getByRole("button", { name: "Découvrir", exact: true }).click();
}

async function answer(page: Page, option: string) {
  await page.getByRole("button", { name: option }).click();
  await next(page).click();
}

/** The lesson's three screens and the recognition. */
async function learn(page: Page) {
  await expect(page.getByRole("heading", { name: "Métaphore" })).toBeVisible();
  expect(await halo(page)).toBe("#a88bff");
  await noOverflow(page);
  await next(page).click();
  await expect(page.getByText("Dans la vraie vie")).toBeVisible();
  await noOverflow(page);
  await next(page).click();

  // A wrong answer is said, and the question stays open.
  await expect(next(page)).toBeDisabled();
  await page.getByRole("button", { name: "Il est rusé comme un renard." }).click();
  await expect(page.getByText("Pas celle-là, essaie encore.")).toBeVisible();
  await expect(next(page)).toBeDisabled();
  await answer(page, "Ce voisin, c'est un vrai renard.");

  await answer(page, "Elle déborde d'énergie.");
  await answer(page, "La boulangerie, ce matin, c'était une ruche.");
  await answer(page, "Il est presque vide.");
}

async function write(page: Page, sentence: string) {
  await writeAnswers(page);
  await page.getByRole("textbox", { name: "Ta phrase" }).fill(sentence);
  await page.getByRole("button", { name: "Faire évaluer" }).click();
  await page.getByRole("button", { name: "Voir mon retour" }).click();
  await expect(page.getByText("Emploi validé.")).toBeVisible();
  await noOverflow(page);
  await next(page).click();
}

test("a notion goes from its lesson to a reply, and resumes where it was left", async ({
  page,
}) => {
  const sent = await fakeCorrections(page);
  await open(page);
  await learn(page);

  // Left after the recognition: discovered, and taken up again at the third step.
  await expect(page.getByText("Appliquer · thème donné")).toBeVisible();
  await expect.poll(() => storedSteps(page)).toBe(2);
  await page.reload();
  await openFigures(page);
  await page.getByRole("button", { name: "Continuer la découverte" }).click();

  await write(page, "Le bus du matin, c'est une boîte de sardines.");
  await expect(page.getByText("Créer · ton sujet")).toBeVisible();
  await noOverflow(page);
  await page.getByRole("radio", { name: "Ton sommeil" }).check();
  await write(page, "Mon réveil est un tyran.");

  await writeAnswers(page);
  await page.getByRole("button", { name: "Lancer le défi" }).click();
  await page.getByRole("textbox", { name: "Ta réponse" }).fill("Mon salon est un musée.");
  await page.getByRole("button", { name: "Valider" }).click();
  await page.getByRole("button", { name: "Voir mon retour" }).click();
  await expect(page.getByText("Garde une seule image.")).toBeVisible();
  await noOverflow(page);
  await next(page).click();

  await expect(page.getByRole("heading", { name: "Terminé" })).toBeVisible();
  await expect(page.getByText("rejoindra tes révisions à partir de demain")).toBeVisible();
  await expect(page.getByText("Ta meilleure phrase")).toBeVisible();
  await noOverflow(page);
  await next(page).click();

  expect(sent.map((request) => request.exerciseType)).toEqual([
    "production",
    "production",
    "flash-drill",
  ]);
  expect(sent[0]?.topic).toBeTruthy();
  expect(sent[1]?.topic).toBe("Ton sommeil");
  expect(sent[2]?.imposedFigure?.id).toBe("figure.metaphore");
});

// T12.3 (F-44, ADR 0022): a technique's steps 3 and 4 reply without a chrono, then the challenge.
test("a technique goes from its lesson to the timed challenge", async ({ page }) => {
  const sent = await fakeCorrections(page);
  await page.clock.setFixedTime(new Date("2026-12-26T08:00:00Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  const openStep = async () => {
    await page.getByRole("button", { name: "Parcours", exact: true }).click();
    await page.getByRole("button", { name: /^Repartie/ }).click();
    await page.getByRole("button", { name: /^Niveau 1/ }).click();
    await page.getByRole("button", { name: /Reformuler/ }).click();
  };
  await openStep();
  await expect(page.getByRole("article", { name: "Reformuler" })).toContainText(
    "Repartie · niveau 1",
  );
  await page.getByRole("button", { name: "Découvrir", exact: true }).click();

  // The lesson: the idea, the examples, the trap, then three recognitions.
  await expect(page.getByRole("heading", { name: "Reformuler" })).toBeVisible();
  expect(await halo(page)).toBe("#ff7a59");
  await noOverflow(page);
  await next(page).click();
  // Three exchanges, everyday life first; the others wait in "Tous les exemples".
  await expect(page.getByText("Toi", { exact: true })).toHaveCount(3);
  await expect(page.getByText("En couple")).toHaveCount(0);
  await noOverflow(page);
  await next(page).click();
  await answer(page, "« Tu en as assez de m'attendre, c'est ça ? »");
  await answer(page, "« Tu aurais aimé qu'on les regarde ensemble ? »");
  await answer(page, "Elle redit à sa manière ce que ta sœur attend.");
  await answer(page, "« Les cartons vous gênent pour passer, c'est ça ? »");

  const reply = async () => {
    await writeAnswers(page);
    await page.getByRole("textbox", { name: "Ta réponse" }).fill("Tu voudrais me voir plus ?");
    await page.getByRole("button", { name: "Faire évaluer" }).click();
    await page.getByRole("button", { name: "Voir mon retour" }).click();
    await expect(page.getByText("Garde une seule image.")).toBeVisible();
    await expect(page.getByText("Rapidité")).toHaveCount(0);
    await noOverflow(page);
    await next(page).click();
  };

  // Step 3: a line is given.
  await expect(page.getByRole("heading", { name: /Réponds avec la technique/ })).toBeVisible();
  await noOverflow(page);
  await reply();

  // Step 4: the learner picks the situation.
  await expect(page.getByText("Choisis une situation")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("radio", { name: "En couple" }).check();
  await noOverflow(page);
  await reply();

  // Step 5: against the clock.
  await writeAnswers(page);
  await page.getByRole("button", { name: "Lancer le défi" }).click();
  await page.getByRole("textbox", { name: "Ta réponse" }).fill("Tu te sens mis de côté ?");
  await page.getByRole("button", { name: "Valider" }).click();
  await page.getByRole("button", { name: "Voir mon retour" }).click();
  await expect(page.getByText("Garde une seule image.")).toBeVisible();
  await noOverflow(page);
  await next(page).click();

  await expect(page.getByRole("heading", { name: "Terminé" })).toBeVisible();
  await noOverflow(page);
  await next(page).click();

  expect(sent.map((request) => request.imposedTechniqueId)).toEqual([
    "technique.reformuler",
    "technique.reformuler",
    "technique.reformuler",
  ]);
  expect(sent.map((request) => request.timeLimitSeconds === null)).toEqual([true, true, false]);
});

test("offline, the lesson and the recognition work and the rest waits", async ({
  page,
  context,
}) => {
  await open(page);
  await context.setOffline(true);
  await learn(page);
  await expect(page.getByRole("heading", { name: "Cette étape demande le réseau" })).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the lesson shows everything without moving", async ({ page }) => {
    const running = () => page.evaluate(() => document.getAnimations().length);
    await open(page);
    await expect(page.getByText("Le matin, mon père est un ours.")).toBeVisible();
    expect(await running()).toBe(0);
    await next(page).click();
    await next(page).click();
    await page.getByRole("button", { name: "Il est rusé comme un renard." }).click();
    await expect(page.getByText("Pas celle-là, essaie encore.")).toBeVisible();
    expect(await running()).toBe(0);
  });
});

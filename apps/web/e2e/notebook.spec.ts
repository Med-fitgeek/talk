import { type Page, expect, test } from "@playwright/test";

import { openFree } from "./framework.ts";

// T5.4 (F-23) on a phone-sized screen, fictitious data only. /anonymize and /generate are answered
// here: e2e runs must not spend API credit.
test.use({ viewport: { width: 375, height: 812 } });

const SHOTS = process.env["SHOTS_DIR"];

const sse = (data: unknown) => ({
  status: 200,
  headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
  body: `event: done\ndata: ${JSON.stringify(data)}\n\n`,
});

async function fakeNotebook(page: Page) {
  await page.route("**/anonymize", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return route.fulfill(
      sse({
        anonymization: {
          context: "Point d'équipe avec un collègue, sur le suivi d'un dossier.",
          theirLine: "Tu as encore oublié de prévenir le client ?",
          myLine: "Euh, je crois pas.",
          wishedLine: null,
          privacyFlag: false,
        },
        promptVersion: "anonymize@1",
        model: "claude-haiku-5-5",
      }),
    );
  });
  await page.route("**/generate", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return route.fulfill(
      sse({
        variants: [1, 2, 3].map((n) => ({
          context: `Scène fictive ${String(n)}.`,
          theirLine: `Réplique fictive ${String(n)} ?`,
        })),
        promptVersion: "notebook-variants@1",
        model: "claude-haiku-5-5",
      }),
    );
  });
}

/** Everything IndexedDB holds, as text. */
function stored(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("talk");
      open.onsuccess = () => {
        resolve(open.result);
      };
      open.onerror = () => {
        reject(new Error("open"));
      };
    });
    const names = [...db.objectStoreNames];
    const rows = await Promise.all(
      names.map(
        (name) =>
          new Promise<unknown>((resolve) => {
            const all = db.transaction(name).objectStore(name).getAll();
            all.onsuccess = () => {
              resolve(all.result);
            };
          }),
      ),
    );
    db.close();
    return JSON.stringify(rows);
  });
}

const openNotebook = (page: Page) => openFree(page, "Carnet");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
});

test("a fictitious situation becomes three drills, readable offline, then deleted", async ({
  page,
  context,
}) => {
  await fakeNotebook(page);
  await openNotebook(page);
  await page.getByRole("button", { name: "Noter une situation" }).click();
  await page.getByLabel(/Le contexte/).fill("Point d'équipe avec Zébulon Testeur.");
  await page.getByLabel(/La phrase de l'autre/).fill("Zébulon : tu as encore oublié ?");
  await page.getByRole("button", { name: "Anonymiser" }).click();

  await expect(page.getByRole("heading", { name: "Vérifie la version anonymisée" })).toBeVisible();
  expect(await stored(page)).not.toContain("Zébulon");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/notebook-check.png`, fullPage: true });
  await page.getByRole("button", { name: "Valider et créer les drills" }).click();

  const entry = page.locator("details.attempt");
  await entry.locator("summary").click();
  await expect(entry.getByRole("listitem")).toHaveCount(3);
  expect(await stored(page)).not.toContain("Zébulon");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/notebook-entry.png`, fullPage: true });

  await entry.getByRole("button", { name: "S'entraîner" }).click();
  await page.getByLabel("À l'écrit").check();
  await page.getByRole("button", { name: "Lancer le drill" }).click();
  await expect(page.getByRole("blockquote", { name: "On te dit" })).toContainText(
    "Réplique fictive",
  );
  await expect(page.getByRole("button", { name: "Valider" })).toBeInViewport({ ratio: 1 });

  // Still there once offline.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await openNotebook(page);
  await expect(page.getByRole("button", { name: "Noter une situation" })).toBeDisabled();
  await page.locator("details.attempt summary").click();
  await expect(page.getByRole("listitem")).toHaveCount(3);

  await page.getByRole("button", { name: "Supprimer" }).click();
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await expect(page.getByText("Aucune situation pour l'instant.")).toBeVisible();
});

import { type Page, expect, test } from "@playwright/test";

// T1.3, F-03: local data lives in IndexedDB and survives a reload of the app.
async function profiles(page: Page): Promise<{ id: string; reminderTime: string | null }[]> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("talk");
        request.onerror = () => {
          reject(new Error("cannot open the talk database"));
        };
        request.onsuccess = () => {
          const db = request.result;
          const all = db.transaction("profiles").objectStore("profiles").getAll();
          all.onsuccess = () => {
            db.close();
            resolve(all.result as { id: string; reminderTime: string | null }[]);
          };
        };
      }),
  );
}

test("the profile created on first launch is the same after a reload", async ({ page }) => {
  await page.goto("/");
  await expect.poll(async () => (await profiles(page)).length).toBe(1);
  const [first] = await profiles(page);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Avant de commencer" })).toBeVisible();
  expect(await profiles(page)).toEqual([first]);
});

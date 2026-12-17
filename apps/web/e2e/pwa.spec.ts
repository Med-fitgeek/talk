import { expect, test } from "@playwright/test";

// F-01: the app meets the installability requirements (manifest, icons, active service worker).
test("is installable", async ({ page, request }) => {
  await page.goto("/");

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(manifestHref).toBeTruthy();
  const manifest = (await (await request.get(manifestHref ?? "")).json()) as {
    name: string;
    display: string;
    start_url: string;
    icons: { src: string; sizes: string; purpose?: string }[];
  };
  expect(manifest.name).toBe("Talk");
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/");
  expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
    expect.arrayContaining(["192x192", "512x512"]),
  );
  for (const icon of manifest.icons) {
    expect((await request.get(`/${icon.src}`)).ok()).toBe(true);
  }
  expect((await request.get("/apple-touch-icon-180x180.png")).ok()).toBe(true);

  const swState = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    return registration.active?.state;
  });
  expect(swState).toBe("activated");
});

// The app shell opens without network once the service worker has precached it.
test("opens offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText(/hors-ligne/);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Talk" })).toBeVisible();
});

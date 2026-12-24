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

  await expect
    .poll(() => page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state))
    .toBe("activated");
});

// The app shell opens without network once the service worker has precached it.
test("opens offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByText(/prête à fonctionner hors-ligne/)).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Avant de commencer" })).toBeVisible();
});

// T8.1 (design.md section 3): the fonts come with the app, offline included, from nowhere else.
test("serves its fonts itself, offline too", async ({ page, context, baseURL }) => {
  const origins = new Set<string>();
  page.on("request", (request) => origins.add(new URL(request.url()).origin));
  await page.goto("/");
  await expect(page.getByText(/prête à fonctionner hors-ligne/)).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  const loaded = await page.evaluate(async () => {
    const fonts = await Promise.all(
      ["600 1rem 'EB Garamond'", "italic 500 1rem 'EB Garamond'", "1rem Nunito"].map((font) =>
        document.fonts.load(font, "Été"),
      ),
    );
    const extended = await Promise.all(
      ["1rem Nunito", "600 1rem 'EB Garamond'"].map((font) => document.fonts.load(font, "Łódź")),
    );
    return [...fonts, ...extended].map((faces) => faces.map((face) => face.status));
  });
  for (const statuses of loaded) {
    expect(statuses.length).toBeGreaterThan(0);
    expect(statuses.every((status) => status === "loaded")).toBe(true);
  }
  expect([...origins]).toEqual([new URL(baseURL ?? "").origin]);
});

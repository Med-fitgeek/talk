import { expect, test } from "@playwright/test";

// ADR 0020: the theme chosen in the settings, kept and applied at the next opening.
test.use({ colorScheme: "light" });

test("a chosen theme stays, whatever the device says", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai compris" }).click();
  await page.getByRole("button", { name: "Réglages" }).click();
  await expect(page.getByRole("radio", { name: "Auto" })).toBeChecked();
  await page.getByText("Sombre", { exact: true }).click();
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("color", "rgb(244, 241, 234)");

  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute(
    "content",
    "#100f0e",
  );

  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByText("Auto", { exact: true }).click();
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "dark");
});

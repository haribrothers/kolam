import { expect, type Page, test } from "@playwright/test";

const sheet = "/system/themes-states";
const card = (page: Page, id: string) =>
  page.locator(`[data-testid=theme-card][data-theme-id="${id}"]`);

test.describe("US-SITE-26 Copy a theme command or open it in Studio", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows each card's command, by registry id", async ({ page }) => {
    await page.goto("/themes");
    await expect(card(page, "peacock").getByTestId("theme-command")).toHaveText(
      "npx kolamui theme add peacock",
    );
    await expect(card(page, "high-contrast").getByTestId("theme-command")).toHaveText(
      "npx kolamui theme add high-contrast",
    );
    // Neel's registry id is indigo.
    await expect(card(page, "indigo").getByRole("heading", { level: 2 })).toHaveText("Neel");
    await expect(card(page, "indigo").getByTestId("theme-command")).toHaveText(
      "npx kolamui theme add indigo",
    );
  });

  test("copies that card's command and reads Copied for two seconds", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/themes");
    const copy = card(page, "peacock").getByRole("button", { name: "Copy command" });
    await copy.click();
    const copied = card(page, "peacock").getByRole("button", { name: "Copied" });
    await expect(copied).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui theme add peacock",
    );
    // Only the pressed card confirms.
    await expect(card(page, "kolam").getByRole("button", { name: "Copy command" })).toBeVisible();
    await page.waitForTimeout(1_500);
    await expect(copied).toBeVisible();
    await expect(copy).toBeVisible({ timeout: 1_500 });
  });

  test("copies by keyboard", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/themes");
    await card(page, "indigo").getByRole("button", { name: "Copy command" }).focus();
    await page.keyboard.press("Enter");
    await expect(card(page, "indigo").getByRole("button", { name: "Copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui theme add indigo",
    );
  });

  test("selects the command text when copying fails", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new Error("denied")) },
        configurable: true,
      });
    });
    await page.goto("/themes");
    await card(page, "turmeric").getByRole("button", { name: "Copy command" }).click();
    await expect
      .poll(() => page.evaluate(() => window.getSelection()?.toString()))
      .toBe("npx kolamui theme add turmeric");
    await expect(card(page, "turmeric").getByRole("status")).toContainText("Couldn't copy");
  });

  test("hides Open in Studio and Create a theme in Studio until Studio ships", async ({ page }) => {
    await page.goto("/themes");
    await expect(page.getByRole("main").getByText("Open in Studio")).toHaveCount(0);
    await expect(page.getByRole("main").getByText("Create a theme in Studio")).toHaveCount(0);
    await expect(page.getByRole("main").locator("a[href^='/studio']")).toHaveCount(0);
  });

  test("opens Studio with the card's theme, or a new theme, once Studio has shipped", async ({
    page,
  }) => {
    await page.goto(sheet);
    await expect(page.getByRole("link", { name: "Create a theme in Studio" })).toHaveAttribute(
      "href",
      "/studio?theme=new",
    );
    await expect(
      card(page, "indigo").getByRole("link", { name: "Open in Studio with Neel" }),
    ).toHaveAttribute("href", "/studio?theme=indigo");
    await expect(
      card(page, "midnight").getByRole("link", { name: "Open in Studio with Midnight" }),
    ).toHaveAttribute("href", "/studio?theme=midnight");
    // A paid theme's command is the same command; the CLI decides who may run it.
    await expect(card(page, "midnight").getByTestId("theme-command")).toHaveText(
      "npx kolamui theme add midnight",
    );
  });
});

import { expect, test } from "@playwright/test";

const dialogOf = (page: import("@playwright/test").Page) =>
  page.getByRole("dialog", { name: "Search Kolam" });

test.describe("US-SITE-15 Open docs search from anywhere", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("opens on ⌘K or Ctrl K from any page with focus in the field", async ({ page }) => {
    for (const path of ["/", "/docs/installation", "/legal/terms"]) {
      await page.goto(path);
      await page.locator("body").press("ControlOrMeta+k");
      const field = dialogOf(page).getByRole("combobox", { name: "Search Kolam" });
      await expect(field).toBeFocused();
      await expect(field).toHaveAttribute("placeholder", "Search components, docs, icons, themes…");
      await page.keyboard.press("Escape");
    }
  });

  test("opens while typing in another field", async ({ page }) => {
    await page.goto("/docs/installation");
    // Added to the body, which hydration leaves alone; inside the page, hydration can remove it.
    await page.evaluate(() => {
      const input = document.createElement("input");
      input.setAttribute("aria-label", "Other field");
      document.body.append(input);
    });
    await page.getByRole("textbox", { name: "Other field" }).focus();
    await page.keyboard.press("ControlOrMeta+k");
    await expect(dialogOf(page)).toBeVisible();
  });

  test("opens the same dialog from the header field and the phone search icon", async ({
    page,
  }) => {
    await page.goto("/docs");
    await page
      .getByRole("banner")
      .getByRole("button", { name: /^Search/ })
      .click();
    await expect(dialogOf(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("banner").getByRole("button", { name: "Search", exact: true }).click();
    await expect(dialogOf(page)).toBeVisible();
  });

  test("closes on Esc, the esc chip or the scrim, and focus returns to the opener", async ({
    page,
  }) => {
    await page.goto("/docs");
    const opener = page.getByRole("banner").getByRole("button", { name: /^Search/ });

    await opener.click();
    await expect(dialogOf(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialogOf(page)).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.click();
    await dialogOf(page).getByRole("button", { name: "esc (close search)" }).click();
    await expect(dialogOf(page)).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.click();
    await expect(dialogOf(page)).toBeVisible();
    await page.mouse.click(20, 780);
    await expect(dialogOf(page)).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("dims the page behind and makes it inert", async ({ page }) => {
    await page.goto("/docs");
    await page.locator("body").press("ControlOrMeta+k");
    await expect(dialogOf(page)).toBeVisible();
    await expect(page.locator("[data-slot=dialog-backdrop]")).toBeVisible();
    const hidden = await page.evaluate(
      () => document.getElementById("content")?.closest("[inert], [aria-hidden='true']") !== null,
    );
    expect(hidden).toBe(true);
    await expect(page.getByRole("banner")).toHaveCount(0);
  });

  test("fills the screen on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/docs");
    await page.getByRole("banner").getByRole("button", { name: "Search", exact: true }).click();
    const dialog = dialogOf(page);
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(300);
    const box = await dialog.boundingBox();
    expect(box).toMatchObject({ x: 0, y: 0, width: 390, height: 844 });
    // Cancel takes the place of the esc chip.
    await expect(dialog.getByRole("button", { name: "esc (close search)" })).toBeHidden();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
  });

  test("opens 640 px wide on a desktop", async ({ page }) => {
    await page.goto("/docs");
    await page.locator("body").press("ControlOrMeta+k");
    const dialog = dialogOf(page);
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(300);
    expect((await dialog.boundingBox())?.width).toBe(640);
  });
});

import { expect, test } from "@playwright/test";
import { openSearch, searchField } from "./support/search";

const chips = (dialog: import("@playwright/test").Locator) =>
  dialog.getByRole("group", { name: "Search in" }).getByRole("button");

test.describe("US-SITE-36 Narrow search with scope chips and typed filters", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("shows the chips before typing, then each chip's count, dimming those with none", async ({
    page,
  }) => {
    const dialog = await openSearch(page);
    // Blocks waits for phase 4.
    await expect(chips(dialog)).toHaveText([
      "All",
      "Components",
      "Examples",
      "Motion",
      "Icons",
      "Styling",
      "Docs",
    ]);
    await expect(chips(dialog).first()).toHaveAttribute("aria-pressed", "true");
    await searchField(page).fill("calendar");
    await expect(chips(dialog).filter({ hasText: "Components" })).toHaveText(/Components\s*\d+/);
    const styling = chips(dialog).filter({ hasText: "Styling" });
    await expect(styling).toHaveText(/Styling\s*0/);
    await expect(styling).toHaveAttribute("data-dimmed", "");
    // A dimmed chip can still be picked.
    await styling.click();
    await expect(styling).toHaveAttribute("aria-pressed", "true");
    await expect(dialog.getByRole("button", { name: "Remove the Styling filter" })).toBeVisible();
    await expect(searchField(page)).toBeFocused();
  });

  test("turns a typed prefix into a removable token that selects its chip", async ({ page }) => {
    const dialog = await openSearch(page);
    await searchField(page).fill("theme:");
    await expect(dialog.getByRole("button", { name: "Remove the Themes filter" })).toBeVisible();
    await expect(searchField(page)).toHaveValue("");
    await expect(chips(dialog).filter({ hasText: "Styling" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    // Backspace in the empty field removes the token.
    await page.keyboard.press("Backspace");
    await expect(dialog.getByRole("button", { name: "Remove the Themes filter" })).toHaveCount(0);
    await expect(chips(dialog).first()).toHaveAttribute("aria-pressed", "true");

    await searchField(page).fill("fonts:inter");
    await expect(searchField(page)).toHaveValue("inter");
    const rows = dialog.getByRole("listbox").getByRole("option");
    await expect(rows.first()).toContainText("Inter");
    for (const text of await rows.allTextContents()) expect(text).toMatch(/Fonts \/|Pairings ·/);
    // The token's × removes it too.
    await dialog.getByRole("button", { name: "Remove the Fonts filter" }).click();
    await expect(dialog.getByRole("button", { name: "Remove the Fonts filter" })).toHaveCount(0);
  });

  test("leaves a prefix typed mid-query as plain text", async ({ page }) => {
    const dialog = await openSearch(page);
    await searchField(page).fill("arrow icon:");
    await expect(searchField(page)).toHaveValue("arrow icon:");
    await expect(dialog.locator("[data-slot=search-token]")).toHaveCount(0);
  });

  test("lists every item of a scope chosen with nothing typed: theme: lists every theme", async ({
    page,
    request,
  }) => {
    const themes = await (await request.get("/themes")).text();
    const count = themes.match(/data-testid="theme-card"/g)?.length ?? 0;
    expect(count).toBeGreaterThan(0);
    const dialog = await openSearch(page);
    await searchField(page).fill("theme:");
    await expect(dialog.getByRole("listbox").getByRole("option")).toHaveCount(count);
  });

  test("hints at the prefixes on desktop before typing", async ({ page }) => {
    const dialog = await openSearch(page);
    await expect(dialog.getByText("Narrow with")).toBeVisible();
    await expect(dialog.getByText("icon:", { exact: true })).toBeVisible();
    await expect(dialog.getByText("theme:", { exact: true })).toBeVisible();
    await expect(dialog.getByText("font:", { exact: true })).toBeVisible();
    await searchField(page).fill("date");
    await expect(dialog.getByText("Narrow with")).toHaveCount(0);
  });

  test("scrolls the chips sideways on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const dialog = await openSearch(page);
    const row = dialog.getByRole("group", { name: "Search in" });
    const fits = await row.evaluate((node) => {
      const scroller = node.parentElement as HTMLElement;
      return {
        wraps: node.scrollHeight > (node.firstElementChild?.clientHeight ?? 0) * 1.5,
        scrolls: scroller.scrollWidth > scroller.clientWidth,
        overflow: getComputedStyle(scroller).overflowX,
      };
    });
    expect(fits.wraps).toBe(false);
    expect(fits.scrolls).toBe(true);
    expect(fits.overflow).toBe("auto");
    // The page itself doesn't scroll sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

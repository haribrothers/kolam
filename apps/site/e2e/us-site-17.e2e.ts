import { expect, type Page, test } from "@playwright/test";

async function searchFor(page: Page, query: string) {
  await page.goto("/docs");
  await page.locator("body").press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog", { name: "Search Kolam" });
  await dialog.getByRole("combobox").fill(query);
  await expect(dialog.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
  return dialog;
}

const selectedIndex = async (page: Page) =>
  page
    .getByRole("option")
    .evaluateAll((options) => options.findIndex((o) => o.getAttribute("aria-selected") === "true"));

test.describe("US-SITE-17 Move through results with the keyboard", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("moves across groups in order with ↓ and ↑ and wraps at the ends", async ({ page }) => {
    const dialog = await searchFor(page, "date");
    const count = await dialog.getByRole("option").count();
    expect(count).toBeGreaterThan(1);
    for (let i = 1; i < count; i++) {
      await page.keyboard.press("ArrowDown");
      expect(await selectedIndex(page)).toBe(i);
    }
    await page.keyboard.press("ArrowDown");
    expect(await selectedIndex(page)).toBe(0);
    await page.keyboard.press("ArrowUp");
    expect(await selectedIndex(page)).toBe(count - 1);
  });

  test("opens the highlighted page with ↵ and closes", async ({ page }) => {
    const dialog = await searchFor(page, "installation");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/docs\/installation$/);
    await expect(dialog).toBeHidden();
  });

  test("opens it in a new tab with ⌘↵ or Ctrl ↵ and stays open", async ({ page, context }) => {
    const dialog = await searchFor(page, "installation");
    const [tab] = await Promise.all([
      context.waitForEvent("page"),
      page.keyboard.press("ControlOrMeta+Enter"),
    ]);
    await tab.waitForLoadState();
    expect(tab.url()).toMatch(/\/docs\/installation$/);
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/docs$/);
  });

  test("shows the keyboard hints in the footer", async ({ page }) => {
    const dialog = await searchFor(page, "date");
    await expect(dialog.getByText("to move")).toBeVisible();
    await expect(dialog.getByText("to open")).toBeVisible();
    await expect(dialog.getByText("to close")).toBeVisible();
    await expect(dialog.getByText("esc to close")).toBeVisible();
  });

  test("points the combobox at the active result for screen readers", async ({ page }) => {
    const dialog = await searchFor(page, "date");
    const field = dialog.getByRole("combobox");
    await page.keyboard.press("ArrowDown");
    const active = await field.getAttribute("aria-activedescendant");
    expect(active).toBeTruthy();
    await expect(page.locator(`[id="${active}"]`)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(`[id="${active}"]`)).toHaveRole("option");
  });

  test("moves the highlight on hover only once the pointer moves", async ({ page }) => {
    const dialog = await searchFor(page, "date");
    const second = dialog.getByRole("option").nth(1);
    await second.hover();
    await expect(second).toHaveAttribute("aria-selected", "true");
  });
});

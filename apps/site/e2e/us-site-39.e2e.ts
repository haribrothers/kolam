import { expect, type Page, test } from "@playwright/test";
import { searchDialog, searchField } from "./support/search";

const card = (page: Page, id: string) =>
  page.locator(`[data-testid=theme-card][data-theme-id="${id}"]`);
const notice = (page: Page) => page.getByTestId("address-notice");
const historyLength = (page: Page) => page.evaluate(() => window.history.length);

test.describe("US-SITE-39 Open a theme, look, font or icon from its address", () => {
  test.use({ viewport: { width: 1440, height: 950 } });

  test("applies the theme named in the address and marks its card", async ({ page }) => {
    await page.goto("/themes?theme=peacock");
    await expect(page.getByTestId("themes-gallery")).toHaveAttribute(
      "data-applied-theme",
      "peacock",
    );
    await expect(card(page, "peacock")).toHaveAttribute("aria-current", "true");
    await expect(card(page, "peacock")).toBeInViewport();
    await expect(
      card(page, "peacock").getByRole("button", { name: "Apply to page" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(notice(page)).toHaveCount(0);

    // Applying another theme rewrites the address without a new history entry.
    const before = await historyLength(page);
    await card(page, "turmeric").getByRole("button", { name: "Apply to page" }).click();
    await expect(page).toHaveURL(/\/themes\?theme=turmeric$/);
    await expect(card(page, "turmeric")).toHaveAttribute("aria-current", "true");
    await expect(card(page, "peacock")).not.toHaveAttribute("aria-current", "true");
    expect(await historyLength(page)).toBe(before);
  });

  test("shows every theme with a notice for one it doesn't have", async ({ page }) => {
    await page.goto("/themes?theme=zebra");
    await expect(notice(page)).toContainText(
      'Couldn\'t find the theme "zebra", so this shows every theme.',
    );
    await expect(page.locator("[data-testid=theme-card][aria-current]")).toHaveCount(0);
    await notice(page).getByRole("button", { name: "Dismiss" }).click();
    await expect(notice(page)).toHaveCount(0);
  });

  test("selects the look named in the address, and writes a picked look back", async ({ page }) => {
    await page.goto("/looks?look=brutal");
    const look = (name: string) =>
      page
        .getByRole("complementary", { name: "Controls" })
        .getByRole("group", { name: "Look" })
        .getByRole("button", { name, exact: true });
    await expect(look("Brutal")).toHaveAttribute("aria-pressed", "true");
    const before = await historyLength(page);
    await look("Flat").click();
    await expect(page).toHaveURL(/look=flat/);
    expect(await historyLength(page)).toBe(before);

    await page.goto("/looks?look=zebra");
    await expect(notice(page)).toContainText(
      'Couldn\'t find the look "zebra", so this shows Glass.',
    );
    await expect(look("Glass")).toHaveAttribute("aria-pressed", "true");
  });

  test("opens a pairing or a single font on the type page", async ({ page }) => {
    const specimen = page.getByTestId("type-specimen");
    await page.goto("/type?pairing=editorial");
    await expect(specimen).toContainText("Editorial");
    await expect(specimen.locator('[data-role="heading"]')).toContainText("Fraunces");

    // One font goes in the role it suits.
    await page.goto("/type?font=inter");
    await expect(specimen.locator('[data-role="body"]')).toContainText("Inter");
    await page.goto("/type?font=fraunces");
    await expect(specimen.locator('[data-role="heading"]')).toContainText("Fraunces");
    await page.goto("/type?font=jetbrains-mono");
    await expect(specimen.locator('[data-role="code"]')).toContainText("JetBrains Mono");

    await page.goto("/type?font=zebra");
    await expect(page.getByTestId("type-notice")).toContainText('"zebra"');
  });

  test("selects a Kolam icon or a pack icon named in the address", async ({ page }) => {
    const grid = page.getByTestId("icon-grid");
    await page.goto("/icons?icon=trash");
    await expect(page.getByRole("heading", { level: 2, name: "trash", exact: true })).toBeVisible();
    await expect(grid.locator('[data-icon-tile="trash"]')).toHaveAttribute("aria-selected", "true");

    // Picking another icon rewrites the address without a new history entry.
    const before = await historyLength(page);
    await grid.locator('[data-icon-tile="x"]').click();
    await expect(page).toHaveURL(/\/icons\?icon=x$/);
    expect(await historyLength(page)).toBe(before);

    await page.goto("/icons?icon=zebra");
    await expect(notice(page)).toContainText(
      'Couldn\'t find the icon "zebra", so this shows calendar.',
    );
    await page.goto("/icons?pack=zebra");
    await expect(notice(page)).toContainText(
      'Couldn\'t find the icon pack "zebra", so this shows Lucide.',
    );
  });

  test("opens a pack icon picked in search on the icons page with its pack", async ({ page }) => {
    await page.goto("/docs");
    await page.locator("body").press("ControlOrMeta+k");
    await searchField(page).fill("icon:rocket");
    const pack = searchDialog(page).getByRole("listbox", { name: "More in Lucide" });
    const first = pack.getByRole("option").first();
    await expect(first).toBeVisible();
    const name = (await first.getAttribute("aria-label")) ?? "";
    await first.click();
    await expect(page).toHaveURL(new RegExp(`/icons\\?icon=${name}(&pack=lucide)?$`));
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
  });
});

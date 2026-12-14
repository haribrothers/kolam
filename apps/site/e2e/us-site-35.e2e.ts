import { expect, test } from "@playwright/test";
import { groupNames, searchDialog, searchFor } from "./support/search";

const group = (page: import("@playwright/test").Page, name: string) =>
  searchDialog(page).getByRole("listbox").getByRole("group", { name, exact: true });

test.describe("US-SITE-35 Find pages, examples, icons and styling in search", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("keeps the fixed group order when titles tie: calendar is a component and an icon", async ({
    page,
  }) => {
    const dialog = await searchFor(page, "calendar");
    const names = await groupNames(dialog);
    expect(names.indexOf("Components")).toBeLessThan(names.indexOf("Icons"));
    expect(names[0]).toBe("Components");
  });

  test("lifts the group with an exact title match: inter puts Styling above Examples", async ({
    page,
  }) => {
    const dialog = await searchFor(page, "inter");
    const names = await groupNames(dialog);
    expect(names[0]).toBe("Styling");
    expect(names).toContain("Examples");
    await expect(group(page, "Styling").getByRole("option").first()).toContainText(
      "InterFonts / Sans",
    );
  });

  test("lists header pages only when a title or alias matches, at most two", async ({ page }) => {
    const dialog = await searchFor(page, "tables");
    const pages = group(page, "Pages").getByRole("option");
    await expect(pages.first()).toContainText("Tables");
    expect(await pages.count()).toBeLessThanOrEqual(2);
    expect((await groupNames(dialog))[0]).toBe("Pages");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/data\/tables$/);
  });

  test("opens an example at its card on the Tables or Charts page", async ({ page }) => {
    await searchFor(page, "interactive area");
    const example = group(page, "Examples").getByRole("option").first();
    await expect(example).toContainText("Charts / Area");
    await example.click();
    await expect(page).toHaveURL(/\/data\/charts#chart-area-interactive$/);
    await expect(page.locator("[id='chart-area-interactive']")).toBeInViewport();
  });

  test("lists matching Kolam icons, three at most, then a row for the whole pack", async ({
    page,
  }) => {
    await searchFor(page, "arrow");
    const icons = group(page, "Icons").getByRole("option");
    await expect(icons).toHaveCount(4);
    await expect(icons.first()).toContainText("Icons / Kolam");
    await expect(icons.last()).toContainText("More arrow icons in Lucide");
    await icons.last().click();
    await expect(
      searchDialog(page).getByRole("button", { name: "Remove the Icons filter" }),
    ).toBeVisible();
  });

  test("names each styling row's kind and opens its page with it applied", async ({ page }) => {
    await searchFor(page, "peacock");
    const theme = group(page, "Styling").getByRole("option").first();
    await expect(theme).toContainText(/PeacockThemes · /);
    await theme.click();
    await expect(page).toHaveURL(/\/themes\?theme=peacock$/);
    await expect(page.locator("[data-testid=theme-card][data-theme-id=peacock]")).toHaveAttribute(
      "aria-current",
      "true",
    );

    await searchFor(page, "editorial");
    await expect(group(page, "Styling").getByRole("option").first()).toContainText(
      "Pairings · Fraunces, Inter, JetBrains Mono",
    );
  });

  test("shows a docs heading as its own row, opening the page at it", async ({ page }) => {
    await searchFor(page, "glass in detail");
    const heading = group(page, "Docs").getByRole("option").first();
    await expect(heading).toContainText("Looks › Glass in detail");
    await heading.click();
    await expect(page).toHaveURL(/\/docs\/looks#glass-in-detail$/);
  });

  test("shows at most five rows a group under All", async ({ page }) => {
    const dialog = await searchFor(page, "sans");
    for (const each of await dialog.getByRole("listbox").getByRole("group").all()) {
      expect(await each.getByRole("option").count()).toBeLessThanOrEqual(5);
    }
  });
});

import { expect, type Page, test } from "@playwright/test";

const dialogOf = (page: Page) => page.getByRole("dialog", { name: "Search docs" });

async function open(page: Page) {
  await page.locator("body").press("ControlOrMeta+k");
  await expect(dialogOf(page)).toBeVisible();
  return dialogOf(page);
}

test.describe("US-SITE-18 Show recent searches and a clear no-results state", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("suggests Installation, kolam.json and All components with no history", async ({
    page,
    request,
  }) => {
    await page.goto("/docs");
    await page.evaluate(() => localStorage.clear());
    const dialog = await open(page);
    const suggestions = dialog.getByRole("group", { name: "Suggestions" }).getByRole("option");
    const hasKolamJson = (await request.get("/docs/kolam-json")).status() === 200;
    await expect(suggestions).toHaveText([
      /Installation/,
      ...(hasKolamJson ? [/kolam\.json/] : []),
      /All components/,
    ]);
  });

  test("lists the pages I opened from search under Recent, and Delete removes one", async ({
    page,
  }) => {
    await page.goto("/docs");
    await page.evaluate(() => localStorage.clear());
    let dialog = await open(page);
    await dialog.getByRole("combobox").fill("installation");
    await expect(dialog.getByRole("option").first()).toContainText("Installation");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/docs\/installation$/);

    dialog = await open(page);
    const recent = dialog.getByRole("group", { name: "Recent" }).getByRole("option");
    await expect(recent).toHaveCount(1);
    await expect(recent.first()).toHaveText(/^DInstallationDocs \/ Getting started/);
    const stored = await page.evaluate(() => localStorage.getItem("kolam-search-recent"));
    expect(JSON.parse(stored ?? "[]")).toHaveLength(1);

    await expect(recent.first()).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Delete");
    await expect(dialog.getByRole("group", { name: "Recent" })).toHaveCount(0);
    await expect(dialog.getByRole("group", { name: "Suggestions" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("kolam-search-recent"))).toBe("[]");
  });

  test("keeps at most five recent pages", async ({ page }) => {
    await page.goto("/docs");
    await page.evaluate(() => {
      const entries = Array.from({ length: 7 }, (_, i) => ({
        url: `/docs/page-${i}`,
        title: `Page ${i}`,
        group: "docs",
        path: "Docs",
      }));
      localStorage.setItem("kolam-search-recent", JSON.stringify(entries));
    });
    const dialog = await open(page);
    await expect(dialog.getByRole("group", { name: "Recent" }).getByRole("option")).toHaveCount(5);
  });

  test("says when nothing matches and links All components", async ({ page }) => {
    await page.goto("/docs");
    const dialog = await open(page);
    await dialog.getByRole("combobox").fill("zebra");
    await expect(dialog.getByText('No results for "zebra"')).toBeVisible();
    await expect(dialog.getByRole("status")).toHaveText("No results");
    await expect(dialog.getByRole("link", { name: "All components" })).toHaveAttribute(
      "href",
      "/docs/components",
    );
  });
});

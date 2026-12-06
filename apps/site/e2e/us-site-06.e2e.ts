import { expect, type Page, test } from "@playwright/test";

// The marquee is held back until phase 4, so its behaviour is tested on the staging-only preview
// of the homepage with every phase shipped.
const preview = "/system/home-preview";
const section = (page: Page) => page.locator("section[aria-labelledby=blocks-title]");
const row = (page: Page, index: number) =>
  section(page).locator("[data-slot=marquee-row]").nth(index);
const track = (page: Page, index: number) => row(page, index).locator("[data-slot=marquee-track]");
const animation = (page: Page, index: number) =>
  track(page, index).evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      name: style.animationName,
      duration: style.animationDuration,
      state: style.animationPlayState,
    };
  });

test.describe("US-SITE-06 blocks marquee", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("hides the Blocks · templates section until phase 4 ships", async ({ page }) => {
    await page.goto("/");
    await expect(section(page)).toHaveCount(0);
    await expect(page.getByText("Start from a whole app.")).toHaveCount(0);
  });

  test("shows the title, Browse all blocks and the labelled cards", async ({ page }) => {
    await page.goto(preview);
    await expect(section(page)).toContainText("Blocks · templates");
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText(
      "Start from a whole app.",
    );
    await expect(section(page).getByRole("link", { name: "Browse all blocks" })).toHaveAttribute(
      "href",
      "/blocks",
    );
    // The copies that close each loop are hidden from assistive technology.
    await expect(
      section(page).locator("[data-slot=marquee-card]:not([tabindex]) [data-slot=card-label]"),
    ).toHaveText([
      "MarketingNew",
      "Dashboards",
      "eCommerce",
      "Data tables",
      "AI chat",
      "Mail",
      "Calendar",
      "Editor",
      "Workflows",
      "Forms",
      "CRM",
      "Bento",
    ]);
    await expect(section(page).getByRole("link", { name: "Dashboards" })).toHaveCount(1);
  });

  test("scrolls row one left and row two right, about 40 seconds a loop", async ({ page }) => {
    await page.goto(preview);
    await section(page).scrollIntoViewIfNeeded();
    expect(await animation(page, 0)).toMatchObject({
      name: "kolam-marquee-start",
      duration: "40s",
      state: "running",
    });
    expect(await animation(page, 1)).toMatchObject({
      name: "kolam-marquee-end",
      duration: "40s",
      state: "running",
    });
    const x = () => track(page, 0).evaluate((el) => el.getBoundingClientRect().x);
    const start = await x();
    await page.waitForTimeout(600);
    expect(await x()).toBeLessThan(start);
  });

  test("pauses a row while a card in it is hovered or focused", async ({ page }) => {
    await page.goto(preview);
    await section(page).scrollIntoViewIfNeeded();
    await row(page, 0).hover();
    expect((await animation(page, 0)).state).toBe("paused");
    expect((await animation(page, 1)).state).toBe("running");
    await page.mouse.move(0, 0);
    await row(page, 1).getByRole("link").first().focus();
    expect((await animation(page, 1)).state).toBe("paused");
    expect((await animation(page, 0)).state).toBe("running");
  });

  test("keeps the rows still and scrollable by hand with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    expect((await animation(page, 0)).name).toBe("none");
    expect((await animation(page, 1)).name).toBe("none");
    const scroller = await row(page, 0).evaluate((el) => ({
      overflow: getComputedStyle(el).overflowX,
      scrollable: el.scrollWidth > el.clientWidth,
    }));
    expect(scroller).toEqual({ overflow: "auto", scrollable: true });
    await row(page, 0).evaluate((el) => el.scrollBy({ left: 200 }));
    expect(await row(page, 0).evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });

  test("opens a card's template or demo page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    const dashboards = section(page).getByRole("link", { name: "Dashboards" });
    await expect(dashboards).toHaveAttribute("href", "/templates/dashboard/preview");
    await dashboards.click();
    await expect(page).toHaveURL(/\/templates\/dashboard\/preview$/);
  });

  test("shows two cards per view and Browse all blocks below the rows on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    const cards = row(page, 0).locator("[data-slot=marquee-card]");
    const width = (await cards.first().boundingBox())?.width ?? 0;
    expect(width * 2).toBeLessThan(390);
    expect(width * 3).toBeGreaterThan(390);
    const browse = section(page).getByRole("link", { name: "Browse all blocks" });
    await expect(browse).toBeVisible();
    const rowBottom = await row(page, 1).evaluate((el) => el.getBoundingClientRect().bottom);
    expect((await browse.boundingBox())?.y ?? 0).toBeGreaterThan(rowBottom);
  });
});

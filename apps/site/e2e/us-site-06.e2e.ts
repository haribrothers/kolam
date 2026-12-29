import { holdAt, hydrated, loopOf, styleOf } from "./support/home-motion";
import { expect, type Page, test } from "./support/test";

// The marquee is held back until phase 4, so its behaviour is tested on the staging-only preview
// of the homepage with every phase shipped.
const preview = "/system/home-preview";
const section = (page: Page) => page.locator("section[aria-labelledby=blocks-title]");
const row = (page: Page, index: number) =>
  section(page).locator("[data-slot=marquee-row]").nth(index);
const track = (page: Page, index: number) => row(page, index).locator("[data-slot=marquee-track]");

test.describe("US-SITE-06 blocks marquee", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows only the cards whose pages exist, and fills a wide screen with them", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 2560, height: 1200 });
    await page.goto("/");
    const cards = section(page).locator("[data-slot=marquee-card]:not([tabindex])");
    await expect(cards).toHaveCount(6);
    for (const href of await cards.evaluateAll((all) => all.map((a) => a.getAttribute("href")))) {
      expect((await request.get(href as string)).status(), href as string).toBe(200);
    }
    // At the end of a lap the last copy still reaches the far edge.
    await holdAt(track(page, 0), 30_000 - 0.001);
    expect(await track(page, 0).evaluate((el) => el.getBoundingClientRect().right)).toBeGreaterThan(
      2560,
    );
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
    const cards = section(page).locator("[data-slot=marquee-card]:not([tabindex])");
    await expect(cards.locator("[data-slot=card-label]")).toHaveText([
      "Marketing",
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
      "Features",
    ]);
    // "New" is drawn on the Marketing card's picture.
    await expect(cards.first().locator("[aria-hidden=true]")).toContainText("New");
    await expect(section(page).getByRole("link", { name: "Dashboards" })).toHaveCount(1);
    await expect(
      section(page).getByRole("link", { name: "Marketing Template", exact: true }),
    ).toHaveCount(1);
    await expect(cards.locator("[data-slot=card-kind]").first()).toHaveText("Template");
    await expect(section(page)).toContainText(
      "Dashboards, stores, blogs, landing pages and chat, built from the same pieces. Add one with a command and it's yours to change.",
    );
    // Each card is 280 px wide with a 160 px drawing of its kind of screen.
    await expect(cards.first().locator("[data-slot=thumbnail]")).toHaveAttribute(
      "data-kind",
      "marketing",
    );
    const card = await cards.first().boundingBox();
    expect(card?.width).toBeCloseTo(280, 1);
    expect((await cards.first().locator("[aria-hidden=true]").boundingBox())?.height).toBeCloseTo(
      160,
      1,
    );
  });

  test("scrolls row one left and row two right, 60 seconds a lap, without a jump", async ({
    page,
  }) => {
    await page.goto(preview);
    await hydrated(page);
    await section(page).scrollIntoViewIfNeeded();
    await expect(section(page)).toHaveAttribute("data-home-motion", "running");
    expect(await loopOf(track(page, 0))).toMatchObject({
      name: "home-marquee",
      duration: 60_000,
      direction: "normal",
      iterations: Number.POSITIVE_INFINITY,
      state: "running",
    });
    expect(await loopOf(track(page, 1))).toMatchObject({
      name: "home-marquee",
      duration: 60_000,
      direction: "reverse",
      state: "running",
    });
    expect(await styleOf(track(page, 0), "animation-timing-function")).toBe("linear");
    const x = (index: number) => track(page, index).evaluate((el) => el.getBoundingClientRect().x);
    const [first, second] = [await x(0), await x(1)];
    await page.waitForTimeout(700);
    expect(await x(0)).toBeLessThan(first);
    expect(await x(1)).toBeGreaterThan(second);

    // The start and the end of a lap look the same: the second copy of the cards stands exactly
    // where the first stood.
    const firstCard = (index: number) =>
      row(page, 0)
        .locator("ul")
        .nth(index)
        .locator("[data-slot=marquee-card]")
        .first()
        .evaluate((el) => el.getBoundingClientRect().x);
    await holdAt(track(page, 0), 0);
    const startX = await firstCard(0);
    expect(startX).toBe(0);
    await holdAt(track(page, 0), 60_000 - 0.001);
    expect(await firstCard(1)).toBeCloseTo(startX, 0);
  });

  test("fades both rows out at the edges of the screen", async ({ page }) => {
    await page.goto(preview);
    const mask = await styleOf(row(page, 0).locator(".."), "mask-image");
    expect(mask).toContain("rgba(0, 0, 0, 0), rgb(0, 0, 0) 8%, rgb(0, 0, 0) 92%, rgba(0, 0, 0, 0)");
  });

  test("pauses a row while a card in it is hovered or focused", async ({ page }) => {
    await page.goto(preview);
    await hydrated(page);
    await section(page).scrollIntoViewIfNeeded();
    await expect(section(page)).toHaveAttribute("data-home-motion", "running");
    const state = async (index: number) => (await loopOf(track(page, index)))?.state;
    await row(page, 0).hover();
    expect(await state(0)).toBe("paused");
    expect(await state(1)).toBe("running");
    await page.mouse.move(0, 0);
    await row(page, 1).getByRole("link").first().focus();
    expect(await state(1)).toBe("paused");
    expect(await state(0)).toBe("running");
  });

  test("pauses both rows while the section is off screen", async ({ page }) => {
    await page.goto(preview);
    await hydrated(page);
    await expect(section(page)).toHaveAttribute("data-home-motion", "paused");
    expect(await styleOf(track(page, 0), "animation-play-state")).toBe("paused");
    await section(page).scrollIntoViewIfNeeded();
    await expect(section(page)).toHaveAttribute("data-home-motion", "running");
    expect(await styleOf(track(page, 0), "animation-play-state")).toBe("running");
  });

  test("keeps the rows still and scrollable by hand with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    expect(await loopOf(track(page, 0))).toBeNull();
    expect(await loopOf(track(page, 1))).toBeNull();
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

  test("shows 220 px cards, slower laps and Browse all blocks below the rows on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(preview);
    const cards = row(page, 0).locator("[data-slot=marquee-card]");
    expect((await cards.first().boundingBox())?.width).toBeCloseTo(220, 1);
    expect((await loopOf(track(page, 0)))?.duration).toBe(50_000);
    expect((await loopOf(track(page, 1)))?.duration).toBe(60_000);
    const browse = section(page).getByRole("link", { name: "Browse all blocks" });
    await expect(browse).toBeVisible();
    const rowBottom = await row(page, 1).evaluate((el) => el.getBoundingClientRect().bottom);
    expect((await browse.boundingBox())?.y ?? 0).toBeGreaterThan(rowBottom);
  });
});

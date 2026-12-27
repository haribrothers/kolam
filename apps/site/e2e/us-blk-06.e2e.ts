import { expect, type Page, test } from "@playwright/test";

const url = "/blocks/hero-sections/hero-02";
const stage = (page: Page) => page.locator("[data-slot=block-stage]");
const iframe = (page: Page) => stage(page).locator("iframe");
const device = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** The live preview's own width, and where it is drawn on the stage. */
async function shown(page: Page) {
  const inner = await iframe(page).evaluate((el) => (el as HTMLElement).offsetWidth);
  const drawn = await iframe(page).boundingBox();
  const room = await stage(page).boundingBox();
  if (!drawn || !room) throw new Error("The stage isn't on the page");
  return {
    width: inner,
    drawn: Math.round(drawn.width),
    left: drawn.x - room.x,
    right: room.x + room.width - (drawn.x + drawn.width),
    room: room.width,
  };
}

const live = (page: Page) => stage(page).frameLocator("iframe").getByRole("main");

test.describe("US-BLK-06 Preview a block at desktop, tablet and phone widths", () => {
  test("has the breadcrumb, the title and the block live on the stage", async ({ page }) => {
    await page.goto(url);
    const path = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(path.getByRole("listitem")).toHaveText(["Blocks", "Hero sections", "hero-02"]);
    await expect(path.getByRole("link", { name: "Hero sections" })).toHaveAttribute(
      "href",
      "/blocks/hero-sections",
    );
    await expect(path.locator("[aria-current=page]")).toHaveText("hero-02");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Split hero with product shot",
    );
    await expect(iframe(page)).toHaveAttribute("sandbox", "allow-scripts");
    await expect(live(page)).toBeVisible();
  });

  test("opens on Preview, with Code beside it", async ({ page }) => {
    await page.goto(url);
    const view = page.getByRole("radiogroup", { name: "View" });
    await expect(view.getByRole("radio")).toHaveText(["Preview", "Code"]);
    await expect(view.getByRole("radio", { name: "Preview" })).toBeChecked();
    await expect(live(page)).toBeVisible();
  });

  test("resizes the preview to 768 and 390 px, centred on the stage", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url);
    await expect(live(page)).toBeVisible();
    for (const [name, width] of [
      ["Tablet", 768],
      ["Phone", 390],
    ] as const) {
      await device(page, name).click();
      await expect(device(page, name)).toHaveAttribute("aria-pressed", "true");
      await expect.poll(async () => (await shown(page)).drawn).toBe(width);
      const at = await shown(page);
      expect(at.width).toBe(width);
      expect(Math.abs(at.left - at.right)).toBeLessThanOrEqual(1);
      expect(await live(page).evaluate(() => window.innerWidth)).toBe(width);
    }
  });

  test("names each device in a tooltip and works from the keyboard", async ({ page }) => {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    await device(page, "Desktop").focus();
    await page.keyboard.press("ArrowRight");
    await expect(device(page, "Tablet")).toBeFocused();
    await expect(page.locator("[data-slot=tooltip]", { hasText: "Tablet" })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`${url}?device=tablet`);
  });

  test("scales the 1280 px desktop down to a narrower stage, which never scrolls sideways", async ({
    page,
  }) => {
    for (const width of [1024, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${url}?device=desktop`);
      await expect(live(page)).toBeVisible();
      await expect.poll(async () => (await shown(page)).width).toBe(1280);
      await expect
        .poll(async () => Math.abs((await shown(page)).room - (await shown(page)).drawn))
        .toBeLessThanOrEqual(3);
      expect(await stage(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBe(0);
    }
  });

  test("starts on Phone on a phone, and keeps Desktop in the address when it is picked", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url);
    await expect(device(page, "Phone")).toHaveAttribute("aria-pressed", "true");
    await expect(live(page)).toBeVisible();
    await expect.poll(async () => (await shown(page)).width).toBe(390);
    await expect(page).toHaveURL(url);
    await expect(async () => {
      await device(page, "Desktop").click();
      await expect(page).toHaveURL(`${url}?device=desktop`, { timeout: 500 });
    }).toPass();
    await expect.poll(async () => (await shown(page)).width).toBe(1280);
  });

  test("keeps the device in the address and restores it", async ({ page }) => {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    await device(page, "Phone").click();
    await expect(page).toHaveURL(`${url}?device=phone`);
    await page.reload();
    await expect(device(page, "Phone")).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => (await shown(page)).width).toBe(390);
    await page.waitForLoadState("networkidle");
    await device(page, "Desktop").click();
    await expect(page).toHaveURL(url);
  });

  test("changes width over --duration-slow, and at once under reduced motion", async ({ page }) => {
    const transition = () =>
      iframe(page).evaluate((el) => {
        const style = getComputedStyle(el);
        const slow = getComputedStyle(document.documentElement)
          .getPropertyValue("--duration-slow")
          .trim();
        const ms = (value: string) =>
          value.endsWith("ms") ? Number.parseFloat(value) : Number.parseFloat(value) * 1000;
        return {
          property: style.transitionProperty,
          ms: ms(style.transitionDuration.split(",")[0] ?? "0s"),
          slow: ms(slow),
        };
      });
    await page.goto(url);
    const moving = await transition();
    expect(moving.property).toContain("width");
    expect(moving.ms).toBe(moving.slow);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    expect((await transition()).property).toBe("none");
    await expect(live(page)).toBeVisible();
    // A click before the page is interactive does nothing, so it is repeated until it takes.
    await expect(async () => {
      await device(page, "Phone").click();
      await expect(device(page, "Phone")).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
    }).toPass();
    await expect.poll(async () => (await shown(page)).width).toBe(390);
  });

  test("renders a preview by theme, mode and reading direction", async ({ page }) => {
    await page.goto("/preview/hero-02?theme=peacock&mode=dark&dir=rtl");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", "peacock");
    await expect(html).toHaveAttribute("data-mode", "dark");
    await expect(html).toHaveAttribute("dir", "rtl");
    await page.goto("/preview/hero-02?theme=nope&mode=nope&dir=nope");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await expect(html).toHaveAttribute("data-mode", "light");
    await expect(html).toHaveAttribute("dir", "ltr");
    expect(await html.getAttribute("data-theme")).toBeNull();
  });

  test("leads the addresses without a category to the block's page", async ({ request }) => {
    for (const [from, to] of [
      ["/blocks/hero-02", "/blocks/hero-sections/hero-02"],
      ["/blocks/data-table-01", "/blocks/data-tables/data-table-01"],
      ["/blocks/charts-01", "/blocks/charts/charts-01"],
      ["/blocks/table-basic", "/data/tables#table-basic"],
    ]) {
      const response = await request.get(from as string, { maxRedirects: 0 });
      expect(response.status(), from).toBe(308);
      expect(response.headers().location, from).toBe(to);
    }
  });
});

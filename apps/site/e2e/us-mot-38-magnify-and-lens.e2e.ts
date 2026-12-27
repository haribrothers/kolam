import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";

/** The bar of icons that grow near the pointer, and the lens over a photo or a page. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const bar = (page: Page) => stage(page).locator("[data-slot=magnify-bar]");
const lens = (page: Page) => stage(page).locator("[data-slot=zoom-lens]");
/** How wide an element is painted, its own and its parents' transforms counted. */
const wide = (one: Locator) => one.evaluate((element) => element.getBoundingClientRect().width);
const face = (page: Page, name: string | RegExp) =>
  bar(page).getByRole("button", { name }).locator("[data-face]");
const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).include("[data-testid=playground-stage]").analyze()).violations;

/** How far the middle of the lens is from a point, in px. */
const offFrom = (page: Page, point: { x: number; y: number }) =>
  lens(page)
    .locator("[data-lens]")
    .evaluate((glass, { x, y }) => {
      const box = glass.getBoundingClientRect();
      return Math.hypot(box.left + box.width / 2 - x, box.top + box.height / 2 - y);
    }, point);
const isShown = (page: Page) =>
  expect(lens(page).locator("[data-shown]")).toHaveCSS("opacity", "1");
const isAway = (page: Page) => expect(lens(page).locator("[data-shown]")).toHaveCount(0);

test.describe("US-MOT-38 Magnify bar", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the icon under the pointer grows to 1.6 times, its neighbours less, and nothing on the page moves", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/magnify-bar");
    // The icons' bar; the second one on the stage is the list of text links.
    const icons = bar(page).first();
    const [before, size] = [await icons.boundingBox(), await wide(face(page, "Orders"))];
    await bar(page).getByRole("button", { name: "Orders" }).hover();
    await expect.poll(async () => (await wide(face(page, "Orders"))) / size).toBeGreaterThan(1.55);
    const [near, far] = [
      (await wide(face(page, "Photos"))) / size,
      (await wide(face(page, "Arrivals"))) / size,
    ];
    expect(near).toBeGreaterThan(1.05);
    expect(near).toBeLessThan(1.55);
    expect(far).toBeLessThan(near);
    expect(await icons.boundingBox()).toEqual(before);
    await page.mouse.move(2, 2);
    await expect.poll(async () => (await wide(face(page, "Orders"))) / size).toBeLessThan(1.01);
  });

  test("the arrow keys move along the bar, and the focused icon grows and shows its label", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/magnify-bar");
    const size = await wide(face(page, "Orders"));
    await bar(page).getByRole("button").first().focus();
    await page.keyboard.press("ArrowRight");
    const messages = bar(page).getByRole("button", { name: "Messages, 3 unread" });
    await expect(messages).toBeFocused();
    await expect
      .poll(async () => (await wide(face(page, /^Messages/))) / size)
      .toBeGreaterThan(1.55);
    await expect(bar(page).getByText("Messages", { exact: true })).toBeVisible();
    await page.keyboard.press("End");
    await expect(bar(page).getByRole("button", { name: "Settings" })).toBeFocused();
  });

  test("the icons keep their size under reduced motion, and labels still show", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/magnify-bar");
    const size = await wide(face(page, "Orders"));
    await bar(page).getByRole("button", { name: "Orders" }).hover();
    await expect(bar(page).getByText("Orders", { exact: true })).toBeVisible();
    expect(await wide(face(page, "Orders"))).toBeCloseTo(size, 0);
  });

  test("it has no axe violations with a label open", async ({ page }) => {
    await openAnimation(page, "/effects/magnify-bar");
    await bar(page).getByRole("button", { name: "Orders" }).focus();
    await expect(bar(page).getByText("Orders", { exact: true })).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
});

test.describe("US-MOT-38 Zoom lens", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("a 160 px circle follows the pointer, and leaves with it", async ({ page }) => {
    await openAnimation(page, "/effects/zoom-lens");
    const photo = await lens(page).boundingBox();
    if (!photo) throw new Error("The photo isn't there.");
    await isAway(page);
    for (const share of [0.35, 0.6]) {
      const at = { x: photo.x + photo.width * share, y: photo.y + photo.height * share };
      await page.mouse.move(at.x, at.y, { steps: 6 });
      await isShown(page);
      await expect.poll(() => offFrom(page, at)).toBeLessThan(1);
    }
    expect(await wide(lens(page).locator("[data-lens]"))).toBeCloseTo(160, 0);
    expect(await lens(page).boundingBox()).toEqual(photo);
    await page.mouse.move(2, 2);
    await isAway(page);
  });

  test("the arrow keys show and move the lens, and Escape puts it away", async ({ page }) => {
    await openAnimation(page, "/effects/zoom-lens");
    await lens(page).focus();
    await page.keyboard.press("ArrowRight");
    await isShown(page);
    const glass = lens(page).locator("[data-lens]");
    const from = (await glass.boundingBox())?.x ?? 0;
    for (let press = 0; press < 4; press++) await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await glass.boundingBox())?.x ?? 0).toBeGreaterThan(from + 20);
    await page.keyboard.press("Escape");
    await isAway(page);
    await expect(lens(page)).toBeFocused();
  });

  test("text under the glass can be selected and its link is reached", async ({ page }) => {
    await openAnimation(page, "/effects/zoom-lens?style=glass");
    await isShown(page);
    const heading = lens(page).getByText("The potter by the bridge").first();
    await heading.dblclick({ position: { x: 20, y: 10 } });
    expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe("The");
    // The lens's own copy of the page is no second one to a screen reader or to Tab.
    await expect(lens(page).getByRole("link", { name: "Read the whole story" })).toHaveCount(1);
  });

  test("it has no axe violations with the lens shown", async ({ page }) => {
    await openAnimation(page, "/effects/zoom-lens");
    await lens(page).focus();
    await page.keyboard.press("ArrowRight");
    await isShown(page);
    expect(await violations(page)).toEqual([]);
  });
});

test.describe("US-MOT-38 On a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the bar's icons are at least 44 px, stay their size and fit the screen", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/magnify-bar");
    const size = await wide(face(page, "Orders"));
    for (const icon of await bar(page).getByRole("button").all()) {
      const box = await icon.boundingBox();
      expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
    }
    await bar(page).getByRole("button", { name: "Orders" }).tap();
    await expect(bar(page).getByRole("button", { name: "Orders" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(await wide(face(page, "Orders"))).toBeCloseTo(size, 0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });

  test("press and hold shows the lens, and letting go puts it away", async ({ page }) => {
    await openAnimation(page, "/effects/zoom-lens");
    await lens(page).scrollIntoViewIfNeeded();
    const photo = await lens(page).boundingBox();
    if (!photo) throw new Error("The photo isn't there.");
    const finger = { x: photo.x + photo.width / 2, y: photo.y + photo.height * 0.7 };
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await isShown(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await isAway(page);
  });
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";

/** Card peel and folder open on their pages: hover, taps, the sticker in the hand, the papers. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const peel = (page: Page) => stage(page).locator("[data-slot=card-peel]");
const folder = (page: Page) => stage(page).locator("[data-slot=folder-open]");
const placeOf = (element: Locator) =>
  element.evaluate((node) => {
    const { m41, m42 } = new DOMMatrix(getComputedStyle(node).transform);
    return { x: m41, y: m42 };
  });

test.describe("US-MOT-51 Card peel and folder open", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the corner curls back on hover without shifting the card, and what is under it can be read", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/card-peel");
    const box = await peel(page).boundingBox();
    await expect(peel(page)).not.toHaveAttribute("data-peeled");
    await expect(peel(page).locator("[inert]")).toHaveCount(1);
    await peel(page).hover();
    await expect(peel(page)).toHaveAttribute("data-peeled", "");
    await expect(peel(page).locator("[inert]")).toHaveCount(0);
    expect(await peel(page).boundingBox()).toEqual(box);
    await page.mouse.move(2, 2);
    await expect(peel(page)).not.toHaveAttribute("data-peeled");
  });

  test("the Peel button keeps the corner up until it is pressed again", async ({ page }) => {
    await openAnimation(page, "/effects/card-peel");
    const button = peel(page).locator("[data-peel]");
    await page.keyboard.press("Tab");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await button.blur();
    await expect(peel(page)).toHaveAttribute("data-peeled", "");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await expect(peel(page)).not.toHaveAttribute("data-peeled");
  });

  test("a sticker follows the hand, keeps going when thrown and settles inside its box", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/card-peel?shape=sticker&grab=true");
    const sticker = peel(page).locator("[data-grab]");
    // Its edge is cut once its code has loaded, and it can be held from then on.
    await expect(sticker.locator("img + span, span[style*=mask]").first()).toBeAttached();
    const [box, own] = [await peel(page).boundingBox(), await sticker.boundingBox()];
    if (!box || !own) throw new Error("The sticker isn't on the page.");
    const [x, y] = [own.x + own.width * 0.7, own.y + own.height * 0.4];
    await expect(async () => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 20, y, { steps: 3 });
      await expect(sticker).toHaveAttribute("data-held", "", { timeout: 500 });
    }).toPass();
    await page.mouse.move(x + 90, y, { steps: 4 });
    await expect.poll(async () => (await placeOf(sticker)).x).toBeGreaterThan(60);
    await page.mouse.up();
    await expect(sticker).not.toHaveAttribute("data-held");
    // At rest: the same place twice.
    let last = await placeOf(sticker);
    await expect
      .poll(async () => {
        const now = await placeOf(sticker);
        const gap = Math.hypot(now.x - last.x, now.y - last.y);
        last = now;
        return gap;
      })
      .toBeLessThan(0.05);
    expect(Math.abs(last.x)).toBeLessThanOrEqual((box.width - own.width) / 2 + 40);
    await sticker.focus();
    await page.keyboard.press("ArrowLeft");
    await expect.poll(async () => (await placeOf(sticker)).x).toBeLessThan(last.x - 8);
  });

  test("the folder opens on hover, and the arrow keys, Enter and Escape work its papers", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/folder-open");
    const front = folder(page).locator("[aria-expanded]");
    await expect(front).toHaveAttribute("aria-expanded", "false");
    await front.hover();
    await expect(front).toHaveAttribute("aria-expanded", "true");
    await expect(folder(page).getByRole("listitem")).toHaveCount(5);
    await page.mouse.move(2, 2);
    await expect(front).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Tab");
    await front.focus();
    await page.keyboard.press("ArrowRight");
    const papers = folder(page).getByRole("listitem").getByRole("button");
    await expect(papers.nth(0)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(papers.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(stage(page).getByText(/^Opened “Quote/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(front).toHaveAttribute("aria-expanded", "false");
    await expect(front).toBeFocused();
  });

  test("both are in their end state at once under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const running = (root: Locator) =>
      root.evaluate((element) => element.getAnimations({ subtree: true }).length);
    await openAnimation(page, "/effects/card-peel");
    await peel(page).hover();
    await expect(peel(page)).toHaveAttribute("data-peeled", "");
    expect(await running(peel(page))).toBe(0);
    await openAnimation(page, "/effects/folder-open?style=float");
    await folder(page).locator("[aria-expanded]").click();
    await expect(folder(page)).toHaveAttribute("data-open", "");
    expect(await running(folder(page).locator("ul"))).toBe(0);
  });

  test("the hanging papers keep 50 fps, with no long task @perf", async ({ page }) => {
    await openAnimation(page, "/effects/folder-open?style=float");
    await folder(page).locator("[aria-expanded]").click();
    await expect(folder(page)).toHaveAttribute("data-hanging", "");
    const speed = await speedWhilePlaying(folder(page), { while: "animations" });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-51 on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a tap keeps the corner peeled until the next one", async ({ page }) => {
    await openAnimation(page, "/effects/card-peel");
    await peel(page).tap({ position: { x: 60, y: 60 } });
    await expect(peel(page)).toHaveAttribute("data-peeled", "");
    await peel(page).tap({ position: { x: 60, y: 60 } });
    await expect(peel(page)).not.toHaveAttribute("data-peeled");
  });
});

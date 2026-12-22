import { expect, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";

/** Card to dialog on its page: the shared move there and back, focus, and reduced motion. */

const cards = (page: Page) =>
  page.getByTestId("playground-stage").locator("[data-card=card-to-dialog]");
const ghost = (page: Page) => page.locator("[data-motion-ghost]");

/** Notes every place the travelling picture is drawn at, from now on. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const seen: { left: number; top: number; width: number }[] = [];
    Object.assign(window, { ghostPlaces: seen });
    const look = () => {
      const box = document.querySelector("[data-motion-ghost]")?.getBoundingClientRect();
      if (box) seen.push({ left: box.left, top: box.top, width: box.width });
      requestAnimationFrame(look);
    };
    look();
  });
const places = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { ghostPlaces: { left: number; top: number; width: number }[] })
        .ghostPlaces,
  );

test.describe("US-MOT-32 Card to dialog", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the card grows into the dialog from its own place, and goes home on Escape with focus", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/card-to-dialog");
    const card = cards(page).first();
    await card.scrollIntoViewIfNeeded();
    const home = await card.boundingBox();
    if (!home) throw new Error("The card isn't on the page.");
    await watch(page);
    const opener = card.getByRole("button");
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect.poll(async () => (await places(page)).length).toBeGreaterThan(3);
    await expect(ghost(page)).toHaveCount(0);
    const there = await places(page);
    expect(Math.abs((there[0]?.width ?? 0) - home.width)).toBeLessThan(home.width * 0.35);
    const window = await dialog.boundingBox();
    expect(Math.abs((there.at(-1)?.width ?? 0) - (window?.width ?? 0))).toBeLessThan(12);
    await expect
      .poll(() => dialog.evaluate((element) => element.contains(document.activeElement)))
      .toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(ghost(page)).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect(card).toHaveCSS("opacity", "1");
    const back = await places(page);
    expect(Math.abs((back.at(-1)?.left ?? 0) - home.x)).toBeLessThan(12);
  });

  test("it only cross-fades under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/card-to-dialog");
    await watch(page);
    await cards(page).first().getByRole("button").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await places(page)).toEqual([]);
  });
});

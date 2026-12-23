import { expect, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { countDraws, drawsInFrames, sceneReady, setTabHidden, withoutWebGL } from "./support/scene";
import { speedWhilePlaying } from "./support/speed";
import { boxOf, dragBy, expectFingerScrollsPage, inStage } from "./support/stage-scroll";

/** The sphere gallery: looking round the dome, the dialog, and the ball that lands on a link. */

const path = "/effects/sphere-gallery";

test.describe("US-MOT-44 Sphere gallery", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("a drag looks round, and it comes to rest and draws nothing more", async ({ page }) => {
    await countDraws(page);
    await openAnimation(page, path);
    const sphere = inStage(page, "sphere-gallery");
    await sceneReady(sphere);
    const tile = sphere.locator("button[aria-haspopup=dialog]");
    const before = await tile.getAttribute("aria-label");
    await dragBy(page, sphere.locator("[data-stage]"), 320);
    await expect(tile).not.toHaveAttribute("aria-label", before ?? "");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.mouse.move(2, 2);
    await expect.poll(() => drawsInFrames(page), { timeout: 15_000 }).toBe(0);
  });

  test("Enter opens the front picture larger, and Escape gives the focus back", async ({
    page,
  }) => {
    await openAnimation(page, path);
    const sphere = inStage(page, "sphere-gallery");
    await sceneReady(sphere);
    const tile = sphere.locator("button[aria-haspopup=dialog]");
    await tile.focus();
    const before = await boxOf(tile);
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect
      .poll(async () => (await dialog.locator("img").first().boundingBox())?.width ?? 0)
      .toBeGreaterThan(before.width);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(tile).toBeFocused();
  });

  test("the arrow keys go to the next tile and keep the focus on it", async ({ page }) => {
    await openAnimation(page, path);
    const sphere = inStage(page, "sphere-gallery");
    await sceneReady(sphere);
    const tile = sphere.locator("button[aria-haspopup=dialog]");
    await tile.focus();
    const before = await tile.getAttribute("aria-label");
    await page.keyboard.press("ArrowRight");
    await expect(tile).not.toHaveAttribute("aria-label", before ?? "");
    await expect(tile).toBeFocused();
  });

  test("the ball lands on a link after a throw", async ({ page }) => {
    await openAnimation(page, `${path}?preset=lamp-menu`);
    const sphere = inStage(page, "sphere-gallery");
    await sceneReady(sphere);
    await expect(sphere).toHaveAttribute("data-settled", "");
    const link = sphere.locator("[data-stage] a");
    const before = await link.getAttribute("href");
    await dragBy(page, sphere.locator("[data-stage]"), 260, false);
    await expect(sphere).toHaveAttribute("data-settled", "", { timeout: 15_000 });
    await expect(link).not.toHaveAttribute("href", before ?? "");
    await expect(link).toBeVisible();
  });

  test("without WebGL2 it stands still as pictures, and they still open", async ({ page }) => {
    await withoutWebGL(page);
    await openAnimation(page, path);
    const sphere = inStage(page, "sphere-gallery");
    await expect(sphere).toHaveAttribute("data-state", "still");
    await expect(sphere.locator("[data-tile]").first()).toBeVisible();
    await sphere.locator("button[aria-haspopup=dialog]").press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("reduced motion fetches no scene", async ({ page }) => {
    await countDraws(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, path);
    const sphere = inStage(page, "sphere-gallery");
    await expect(sphere).toHaveAttribute("data-state", "still");
    await expect(sphere.locator("[data-tile]").first()).toBeVisible();
    expect(await drawsInFrames(page)).toBe(0);
  });

  test("the ball changes tiles by itself, and Pause stops it", async ({ page }) => {
    await openAnimation(page, `${path}?preset=lamp-menu&autoplay=1`);
    await page.mouse.move(2, 2);
    const sphere = inStage(page, "sphere-gallery");
    await sceneReady(sphere);
    const link = sphere.locator("[data-stage] a");
    const before = await link.getAttribute("href");
    await expect(link).not.toHaveAttribute("href", before ?? "", { timeout: 15_000 });
    await sphere.getByRole("button", { name: "Pause" }).click();
    await expect(sphere.getByRole("button", { name: "Play" })).toBeVisible();
    await expect(sphere).not.toHaveAttribute("data-playing");
  });

  test("it draws nothing in a hidden tab", async ({ page }) => {
    await countDraws(page);
    await openAnimation(page, `${path}?preset=lamp-menu&autoplay=1`);
    const sphere = inStage(page, "sphere-gallery");
    await sceneReady(sphere);
    await setTabHidden(page, true);
    await expect(sphere).not.toHaveAttribute("data-playing");
    await expect.poll(() => drawsInFrames(page)).toBe(0);
  });

  test("keeps 50 fps with no long task while it turns @perf", async ({ page }) => {
    await openAnimation(page, path);
    const sphere = inStage(page, "sphere-gallery");
    await sceneReady(sphere);
    // Looking right again whenever it can keeps it turning for the whole window.
    await sphere.evaluate((node) => {
      const look = [...node.querySelectorAll("button")].find(
        (button) => button.getAttribute("aria-label") === "Look right",
      );
      const again = window.setInterval(() => look?.click(), 400);
      window.setTimeout(() => window.clearInterval(again), 8_000);
    });
    const speed = await speedWhilePlaying(sphere, { while: "[data-state=ready]" });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-44 Sphere gallery on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger that moves up over it scrolls the page", async ({ page }) => {
    await openAnimation(page, path);
    const sphere = inStage(page, "sphere-gallery");
    await sceneReady(sphere);
    await expectFingerScrollsPage(page, sphere.locator("[data-stage]"));
  });
});

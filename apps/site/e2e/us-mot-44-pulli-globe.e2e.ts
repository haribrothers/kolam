import { expect, type Locator, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { countDraws, drawsInFrames, sceneReady, setTabHidden, withoutWebGL } from "./support/scene";
import { speedWhilePlaying } from "./support/speed";
import { boxOf, expectFingerScrollsPage, inStage } from "./support/stage-scroll";

/** The pulli globe: its slow turn, the hand, its points and what stops it. */

const path = "/effects/pulli-globe";
const ball = (globe: Locator) => globe.getByRole("group", { name: "Globe" });
const point = (globe: Locator, name: string) => globe.getByRole("button", { name });
/** How far a point is from the middle of the globe, in px to the right. */
const across = async (globe: Locator, name: string) => {
  const [mark, all] = [await boxOf(point(globe, name)), await boxOf(ball(globe))];
  return mark.x + mark.width / 2 - all.x - all.width / 2;
};

test.describe("US-MOT-44 Pulli globe", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("it turns slowly, and its points' buttons stay on it", async ({ page }) => {
    await openAnimation(page, path);
    await page.mouse.move(2, 2);
    const globe = inStage(page, "pulli-globe");
    await sceneReady(globe);
    const before = await across(globe, "Kochi");
    await expect
      .poll(async () => Math.abs((await across(globe, "Kochi")) - before))
      .toBeGreaterThan(2);
    const all = await boxOf(ball(globe));
    expect(Math.abs(await across(globe, "Kochi"))).toBeLessThanOrEqual(all.width / 2 + 2);
  });

  test("a drag turns it with the hand", async ({ page }) => {
    await openAnimation(page, `${path}?speed=still`);
    const globe = inStage(page, "pulli-globe");
    await sceneReady(globe);
    await point(globe, "Kochi").focus();
    await expect.poll(() => across(globe, "Kochi").then(Math.abs)).toBeLessThan(4);
    await page.keyboard.press("Escape");
    // From beside the point, so it isn't the point that is pressed.
    const all = await boxOf(ball(globe));
    const [x, y] = [all.x + all.width * 0.4, all.y + all.height * 0.7];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 90, y, { steps: 10 });
    await expect.poll(() => across(globe, "Kochi")).toBeGreaterThan(40);
    await page.mouse.up();
  });

  test("focus on a point turns the globe to it and shows its card; Escape puts it away", async ({
    page,
  }) => {
    await openAnimation(page, path);
    const globe = inStage(page, "pulli-globe");
    await sceneReady(globe);
    await ball(globe).focus();
    await page.keyboard.press("Tab");
    const first = globe.locator("button:focus");
    await expect(first).toHaveCount(1);
    const name = ((await first.getAttribute("aria-label")) ?? "").split(",")[0] ?? "";
    await expect.poll(() => across(globe, name).then(Math.abs)).toBeLessThan(4);
    const card = ball(globe).getByText(name, { exact: true }).locator("..");
    await expect(card).toHaveCSS("opacity", "1");
    await page.keyboard.press("Escape");
    await expect(card).toHaveCSS("opacity", "0");
    await expect(first).toBeFocused();
  });

  test("the arrow keys and the buttons turn it", async ({ page }) => {
    await openAnimation(page, `${path}?speed=still`);
    const globe = inStage(page, "pulli-globe");
    await sceneReady(globe);
    const start = await across(globe, "Kochi");
    await ball(globe).focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(async () => Math.abs((await across(globe, "Kochi")) - start))
      .toBeGreaterThan(10);
    await globe.getByRole("button", { name: "Turn left" }).click();
    await expect.poll(async () => Math.abs((await across(globe, "Kochi")) - start)).toBeLessThan(4);
  });

  test("it draws nothing in a hidden tab, and goes on after", async ({ page }) => {
    await countDraws(page);
    await openAnimation(page, path);
    const globe = inStage(page, "pulli-globe");
    await sceneReady(globe);
    await expect.poll(() => drawsInFrames(page)).toBeGreaterThan(0);
    await setTabHidden(page, true);
    await expect.poll(() => drawsInFrames(page)).toBe(0);
    await setTabHidden(page, false);
    await expect.poll(() => drawsInFrames(page)).toBeGreaterThan(0);
  });

  test("without WebGL2, and under reduced motion, it is a still picture that still turns to a point", async ({
    page,
  }) => {
    await withoutWebGL(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, path);
    const globe = inStage(page, "pulli-globe");
    await expect(globe).toHaveAttribute("data-state", "still");
    await expect(globe.locator("canvas")).toBeVisible();
    await ball(globe).focus();
    await page.keyboard.press("Tab");
    const name = await globe.locator("button:focus").getAttribute("aria-label");
    await expect.poll(() => across(globe, name ?? "").then(Math.abs)).toBeLessThan(4);
  });

  test("keeps 50 fps with no long task @perf", async ({ page }) => {
    await openAnimation(page, path);
    await page.mouse.move(2, 2);
    const globe = inStage(page, "pulli-globe");
    await sceneReady(globe);
    const speed = await speedWhilePlaying(globe, { while: "[data-state=ready]" });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-44 Pulli globe on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger that moves up over it scrolls the page", async ({ page }) => {
    await openAnimation(page, path);
    const globe = inStage(page, "pulli-globe");
    await sceneReady(globe);
    await expectFingerScrollsPage(page, ball(globe));
  });
});

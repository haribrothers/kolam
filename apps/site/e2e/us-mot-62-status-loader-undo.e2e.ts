import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  expectCode,
  openAnimation,
  showRail,
  toggleReducedMotion,
} from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";

/** Kolam status, the pulli loader and undo with a countdown, on their pages. */

const stage = (page: Page) => page.getByTestId("playground-stage");
/** Picks `option` in the playground control named `label`: a select or a row of segments. */
async function choose(page: Page, label: string, option: RegExp) {
  const rail = await showRail(page, "Props");
  const select = rail.getByRole("combobox", { name: label });
  if ((await select.count()) > 0) {
    await select.click();
    await page.getByRole("option", { name: option }).click();
  } else
    await rail
      .getByRole("radiogroup", { name: label })
      .getByRole("radio", { name: option })
      .click();
}

/** The running animations under the locator, by name. */
const running = (locator: Locator) =>
  locator.evaluate((element) =>
    element
      .getAnimations({ subtree: true })
      .filter((animation) => animation.playState === "running")
      .map((animation) => (animation as CSSAnimation).animationName || "script"),
  );

test.describe("US-MOT-62 Kolam status, pulli loader and undo", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("one glyph goes from a still loop to a turning line to a drawn check, and a cross on error, announcing each label", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/kolam-status");
    const glyph = stage(page).locator("[data-slot=kolam-status]");
    const art = glyph.locator("svg");
    await expect(glyph).toHaveAttribute("data-status", "idle");
    await choose(page, "Status", /working/i);
    await expect(glyph).toHaveAttribute("data-status", "working");
    await expect(glyph).toHaveAttribute("data-motion-essential", "");
    await expect.poll(async () => (await running(glyph)).length).toBeGreaterThan(0);
    // The same drawing all along: it changes, it isn't swapped.
    const before = await art.evaluate((element) => {
      (element as unknown as { mark: number }).mark = 1;
      return true;
    });
    expect(before).toBe(true);
    const rail = await showRail(page, "Props");
    await rail.getByRole("textbox", { name: "Label" }).fill("Published");
    await choose(page, "Status", /done/i);
    await expect(glyph).toHaveAttribute("data-status", "done");
    expect(await art.evaluate((element) => (element as unknown as { mark?: number }).mark)).toBe(1);
    await expect(glyph.locator("[aria-live=polite]")).toHaveText("Published");
    await choose(page, "Status", /error/i);
    await expect(glyph).toHaveAttribute("data-status", "error");
    await expectCode(page, 'status="error"');
  });

  test("the pulli loader is a Loading status whose dots light up in a wave, in a row or a grid", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/pulli-loader");
    const loader = stage(page).locator("[data-slot=pulli-loader]");
    await expect(loader).toHaveAttribute("role", "status");
    await expect(loader).toHaveAttribute("data-motion-essential", "");
    await expect(loader).toContainText("Loading");
    await expect.poll(async () => (await running(loader)).length).toBeGreaterThan(2);
    const dots = loader.locator(":scope > span[aria-hidden]");
    const row = await dots.count();
    await choose(page, "Layout", /grid/i);
    await expect.poll(() => dots.count()).toBe(row * row);
    await expectCode(page, 'layout="grid"');
  });

  test("undo shows a ring that empties, pauses under the pointer, and calls onUndo when pressed", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/undo-action");
    const bar = stage(page).locator("[data-slot=undo-action]");
    await expect(bar).toContainText("Theme deleted");
    const undo = bar.getByRole("button", { name: /Undo/ });
    await expect(undo).toBeVisible();
    await bar.hover();
    await expect(bar).toHaveAttribute("data-paused", "");
    await page.mouse.move(5, 5);
    await expect(bar).not.toHaveAttribute("data-paused");
    await undo.click();
    await expect(bar).toHaveCount(0);
    await expect(stage(page).getByRole("button", { name: "Delete it again" })).toBeVisible();
  });

  test("with reduced motion the loader keeps moving, slower, and the undo bar shows the seconds left", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/pulli-loader");
    await toggleReducedMotion(page);
    const loader = stage(page).locator("[data-slot=pulli-loader]");
    await expect(loader).toHaveAttribute("data-slow", "");
    await expect.poll(async () => (await running(loader)).length).toBeGreaterThan(2);

    await openAnimation(page, "/interactions/undo-action");
    await toggleReducedMotion(page);
    const bar = stage(page).locator("[data-slot=undo-action]");
    await expect(bar.getByTestId("undo-seconds")).toHaveText(/^\d+$/);
  });

  test("their cards are in the Feedback family on Interactions", async ({ page }) => {
    await page.goto("/interactions");
    for (const name of ["kolam-status", "pulli-loader", "undo-action"]) {
      await expect(page.locator(`[data-effect="${name}"] [data-slot=effect-family]`)).toHaveText(
        /^Feedback/,
      );
    }
  });
});

test.describe("US-MOT-62 Kolam status and pulli loader speed", () => {
  test.describe.configure({ retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the pulli loader's wave keeps 50 fps for 5 s with no long task @perf", async ({ page }) => {
    await openAnimation(page, "/interactions/pulli-loader");
    const loader = stage(page).locator("[data-slot=pulli-loader]");
    await expect.poll(async () => (await running(loader)).length).toBeGreaterThan(2);
    const speed = await speedWhilePlaying(loader, { while: "animations" });
    const description = `${speed.fps.toFixed(1)} fps, ${Math.round(speed.longest)} ms, over ${Math.round(speed.measured)} ms`;
    test.info().annotations.push({ type: "measured", description });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });

  test("kolam status, working, keeps 50 fps for 5 s with no long task @perf", async ({ page }) => {
    await openAnimation(page, "/interactions/kolam-status");
    const glyph = stage(page).locator("[data-slot=kolam-status]");
    await choose(page, "Status", /working/i);
    await expect(glyph).toHaveAttribute("data-status", "working");
    await expect.poll(async () => (await running(glyph)).length).toBeGreaterThan(0);
    const speed = await speedWhilePlaying(glyph, { while: "animations" });
    const description = `${speed.fps.toFixed(1)} fps, ${Math.round(speed.longest)} ms, over ${Math.round(speed.measured)} ms`;
    test.info().annotations.push({ type: "measured", description });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

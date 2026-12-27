import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { lookAfter, passes, unhurried } from "./support/page-clock";
import { apart, drawing, onStage, patches, speedOf } from "./support/patches";

const address = "/effects/image-morph/playground";
/** Each transition with its presets, its own first. */
const presets = {
  melt: ["wet-paint", "heat-haze"],
  wipe: ["shore-wave", "monsoon-curtain"],
  bend: ["glass-sheet", "aquarium"],
  ripple: ["temple-bell", "stepwell"],
  whirl: ["conch-shell", "whirlpool"],
} as const;
type Transition = keyof typeof presets;
const transitions = Object.keys(presets) as Transition[];

const showIn = (page: Page) => onStage(page, "image-morph");

async function open(page: Page, query: string) {
  await unhurried(page);
  await openAnimation(page, `${address}?${query}`);
  const show = showIn(page);
  await drawing(show);
  // Its neighbours are read a frame at a time once it is at rest.
  await passes(page, 500);
  return show;
}

/** Turns to the next slide and gives the pictures part way through and once it is over. */
async function turn(page: Page, show: Locator) {
  const next = () => show.getByRole("button", { name: "Next image" }).click();
  const during = await lookAfter(page, next, 250, () => patches(show));
  await passes(page, 1_200);
  return { during, after: await patches(show) };
}

test.describe("US-MOT-46 the transitions of image morph", () => {
  for (const transition of transitions)
    test(`${transition} draws a change between the slides and ends on the next one`, async ({
      page,
    }) => {
      const show = await open(page, `transition=${transition}&duration=2`);
      const before = await patches(show);
      const { during, after } = await turn(page, show);
      await expect(show.getByText("Image 2 of 4:")).toBeAttached();
      expect(apart(before, after), "the next slide").toBeGreaterThan(4);
      // Part way, it is neither slide.
      expect(apart(during, before), "away from the first").toBeGreaterThan(1);
      expect(apart(during, after), "not yet the second").toBeGreaterThan(1);
    });

  test("bend's glass follows a drag, springs back short of a third and runs on past it", async ({
    page,
  }) => {
    const show = await open(page, "transition=bend");
    const box = await show.boundingBox();
    if (!box) throw new Error("no box");
    const y = box.y + box.height * 0.4;
    const rest = await patches(show);
    await page.mouse.move(box.x + box.width * 0.9, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.75, y, { steps: 6 });
    await passes(page, 150);
    const held = await patches(show);
    expect(apart(rest, held), "the glass where the hand holds it").toBeGreaterThan(1);
    await page.mouse.up();
    await passes(page, 1_000);
    expect(apart(rest, await patches(show)), "back where it was").toBeLessThan(1);
    await expect(show.getByText("Image 1 of 4:")).toBeAttached();
    await page.mouse.move(box.x + box.width * 0.9, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.4, y, { steps: 8 });
    await page.mouse.up();
    await expect(show.getByText("Image 2 of 4:")).toBeAttached();
  });

  test("bend's slides show a large title and an image on their own ground", async ({ page }) => {
    const show = await open(page, "transition=bend");
    const slide = show.locator("[data-slide][data-current]");
    await expect(slide.locator("[data-title]")).toHaveText("Cliff walk");
    await expect(slide.getByRole("img")).toBeVisible();
    const size = await slide
      .locator("[data-title]")
      .evaluate((one) => Number.parseFloat(getComputedStyle(one).fontSize));
    expect(size).toBeGreaterThanOrEqual(32);
  });

  test("turns by the arrow keys, and cross-fades with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, `${address}?transition=melt`);
    const show = showIn(page);
    await expect(show).toHaveAttribute("data-still", "");
    await show.getByRole("button", { name: "Next image" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(show.getByText("Image 2 of 4:")).toBeAttached();
    await expect(show.locator("canvas")).toHaveCount(0);
  });

  for (const transition of transitions)
    for (const preset of presets[transition])
      test(`${preset} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
        const show = await open(page, `preset=${preset}&autoplay=true&autoplayDelay=1`);
        const { fps, longest, size } = await speedOf(page, show);
        const description = `${fps.toFixed(1)} fps, ${Math.round(longest)} ms, ${size}`;
        test.info().annotations.push({ type: "measured", description });
        expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
        expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
      });
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { lookAfter, passes, unhurried } from "./support/page-clock";
import { apart, apartWhereLit, drawing, onStage, patches, speedOf } from "./support/patches";

const address = "/effects/image-ripple/playground";
/** Each style with its presets, its own first. */
const presets = {
  ripple: ["temple-tank", "indigo-vat"],
  grid: ["tiled-pool", "palace-floor"],
  turbulence: ["palm-leaf", "kite-paper"],
  text: ["signboard", "cinema-hoarding"],
} as const;
type Kind = keyof typeof presets;
const kinds = Object.keys(presets) as Kind[];

const imageIn = (page: Page) => onStage(page, "image-ripple");

/** Opens a style at rest, its entrance over. */
async function open(page: Page, query: string) {
  await unhurried(page);
  await openAnimation(page, `${address}?${query}`);
  const image = imageIn(page);
  await drawing(image);
  return image;
}

/**
 * Its picture as a sweep of the pointer across the middle of the box, from side to side, ends. The
 * sweep takes 400 ms of the page's own clock, however slow or quick its frames are.
 */
async function sweep(page: Page, image: Locator) {
  const box = await image.boundingBox();
  if (!box) throw new Error("no box");
  const to = (share: number) => () =>
    page.mouse.move(box.x + box.width * share, box.y + box.height / 2);
  const steps = Array.from({ length: 13 }, (_, step) => to(0.15 + (0.7 * step) / 12));
  return lookAfter(page, steps, 32, () => patches(image));
}

/** Moves the pointer off the box. */
const away = async (page: Page, image: Locator) => {
  const box = await image.boundingBox();
  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) + 200, 10);
};

const query = (kind: Kind) => (kind === "text" ? "target=text" : `style=${kind}`);

test.describe("US-MOT-46 the styles of image ripple", () => {
  for (const kind of kinds)
    test(`${kind} answers a sweep of the pointer and heals once it goes`, async ({ page }) => {
      const image = await open(page, `${query(kind)}&entrance=false&idle=0&warp=0`);
      await away(page, image);
      await passes(page, 1_500);
      const rest = await patches(image);
      const swept = await sweep(page, image);
      // The words fill little of their box, so they are judged where they are.
      const moved = kind === "text" ? apartWhereLit(rest, swept) : apart(rest, swept);
      expect(moved, "how far the sweep moves it").toBeGreaterThan(1.5);
      await away(page, image);
      await expect
        .poll(async () => apart(rest, await patches(image)), { timeout: 30_000 })
        .toBeLessThan(1);
    });

  test("a click sends a ring out through the grid's blocks", async ({ page }) => {
    const image = await open(page, "style=grid&entrance=false");
    await away(page, image);
    await passes(page, 800);
    const rest = await patches(image);
    const box = await image.boundingBox();
    const click = async () => {
      await page.mouse.click(
        (box?.x ?? 0) + (box?.width ?? 0) / 2,
        (box?.y ?? 0) + (box?.height ?? 0) / 2,
      );
      await page.mouse.move(10, 10);
    };
    const clicked = await lookAfter(page, click, 250, () => patches(image));
    expect(apart(rest, clicked)).toBeGreaterThan(1);
  });

  test("with the click trigger, only a click moves it", async ({ page }) => {
    const image = await open(page, "style=ripple&trigger=click&entrance=false&idle=0");
    await away(page, image);
    await passes(page, 800);
    const rest = await patches(image);
    expect(apart(rest, await sweep(page, image))).toBeLessThan(0.5);
    const clicked = await lookAfter(
      page,
      () => image.click(),
      200,
      () => patches(image),
    );
    expect(apart(rest, clicked)).toBeGreaterThan(1);
  });

  test("keeps the real image and its alt text, and shows it plain with reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, `${address}?style=ripple`);
    const image = imageIn(page);
    await expect(image).toHaveAttribute("data-still", "");
    await expect(image.getByRole("img", { name: "Waves on a black sand beach" })).toBeVisible();
    await expect(image.locator("canvas")).toHaveCount(0);
  });

  for (const kind of kinds)
    for (const preset of presets[kind])
      test(`${preset} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
        const image = await open(page, `preset=${preset}`);
        const box = await image.boundingBox();
        // The pointer keeps it moving all through the measurement.
        const moving = (async () => {
          for (let i = 0; i < 60; i++)
            await page.mouse.move(
              (box?.x ?? 0) + (box?.width ?? 0) * (0.2 + 0.6 * Math.abs(Math.sin(i / 6))),
              (box?.y ?? 0) + (box?.height ?? 0) / 2,
              { steps: 4 },
            );
        })();
        const { fps, longest, size } = await speedOf(page, image);
        await moving;
        const description = `${fps.toFixed(1)} fps, ${Math.round(longest)} ms, ${size}`;
        test.info().annotations.push({ type: "measured", description });
        expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
        expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
      });
});

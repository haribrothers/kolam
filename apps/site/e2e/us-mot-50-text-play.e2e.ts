import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { onStage } from "./support/patches";

async function open(page: Page, name: string, query = "") {
  await openAnimation(page, `/effects/${name}/playground?${query}`);
  const item = onStage(page, name);
  await expect(item).toBeVisible();
  return item;
}

const weights = (item: Locator) =>
  item
    .locator("[data-glyph]")
    .evaluateAll((glyphs) =>
      glyphs.map((glyph) =>
        Number(
          /"wght" (\d+)/.exec((glyph as HTMLElement).style.fontVariationSettings)?.[1] ??
            getComputedStyle(glyph).fontWeight,
        ),
      ),
    );
const heaviest = async (item: Locator) => Math.max(...(await weights(item)));

test.describe("US-MOT-50 variable-text", () => {
  test("makes letters near the pointer heavier, the nearest most, and lets them settle", async ({
    page,
  }) => {
    const item = await open(page, "variable-text");
    const rest = await heaviest(item);
    const room = await item.boundingBox();
    const first = item.locator("[data-letter]").first();
    await first.hover();
    await expect.poll(async () => (await weights(item))[0]).toBeGreaterThan(rest + 200);
    const now = await weights(item);
    expect(now[0]).toBe(Math.max(...now));
    // Letters keep their room, so nothing around them moves.
    expect(await item.boundingBox()).toEqual(room);
    await page.mouse.move(0, 0);
    await expect.poll(() => heaviest(item)).toBe(rest);
  });

  test("swells under a press and relaxes when let go with mode=pressure", async ({ page }) => {
    const item = await open(page, "variable-text", "mode=pressure");
    const rest = await heaviest(item);
    await item.locator("[data-letter]").first().hover();
    await page.mouse.down();
    await expect.poll(() => heaviest(item)).toBeGreaterThan(rest + 200);
    await page.mouse.up();
    await expect.poll(() => heaviest(item)).toBe(rest);
  });

  test("keeps one line at its container's width with fit, at rest and under the pointer", async ({
    page,
  }) => {
    const item = await open(page, "variable-text", "fit=true");
    const share = () =>
      item.evaluate((root) => {
        const boxes = [...root.querySelectorAll("[data-glyph]")].map((glyph) =>
          glyph.getBoundingClientRect(),
        );
        const wide =
          Math.max(...boxes.map(({ right }) => right)) - Math.min(...boxes.map(({ left }) => left));
        return wide / root.getBoundingClientRect().width;
      });
    await expect.poll(async () => Math.abs((await share()) - 1)).toBeLessThan(0.02);
    const rest = await heaviest(item);
    await item.locator("[data-letter]").nth(2).hover();
    await expect.poll(() => heaviest(item)).toBeGreaterThan(rest + 200);
    expect(Math.abs((await share()) - 1)).toBeLessThan(0.02);
  });

  test("follows the scroll with follow=scroll", async ({ page }) => {
    const item = await open(page, "variable-text", "follow=scroll");
    await item.scrollIntoViewIfNeeded();
    await expect.poll(() => heaviest(item)).toBeGreaterThan(0);
    const before = (await weights(item)).join();
    await item.hover();
    await page.mouse.wheel(0, 160);
    await expect.poll(async () => (await weights(item)).join()).not.toBe(before);
  });
});

test.describe("US-MOT-50 text-drop", () => {
  const moved = (letter: Locator) =>
    letter.evaluate((node) => (node as HTMLElement).style.transform !== "");

  test("drops again from the keyboard and leaves its letters in place", async ({ page }) => {
    const item = await open(page, "text-drop", "trigger=click");
    const letter = item.locator("[data-letter]").first();
    const plays = () =>
      item.evaluate((root) =>
        root.getAnimations({ subtree: true }).some((one) => one.playState === "running"),
      );
    // Not while a first drop is still on its way.
    await expect.poll(plays).toBe(false);
    const home = await letter.boundingBox();
    await item.getByRole("button", { name: "Drop again" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(plays, { intervals: [20] }).toBe(true);
    await expect.poll(plays).toBe(false);
    expect(await letter.boundingBox()).toEqual(home);
  });

  test("lets a letter be thrown inside its box, and flies it home after returnAfter", async ({
    page,
  }) => {
    const item = await open(page, "text-drop", "grab=true&returnAfter=1");
    const letter = item.locator("[data-letter]").nth(3);
    const outer = await item.boundingBox();
    // The letters can be held once their bodies have loaded and they have landed.
    await expect(async () => {
      await letter.hover();
      await page.mouse.down();
      await expect(letter).toHaveAttribute("data-held", "", { timeout: 200 });
    }).toPass();
    const from = await letter.boundingBox();
    if (!from || !outer) throw new Error("no box");
    await page.mouse.move(from.x + 90, from.y - 30, { steps: 5 });
    await page.mouse.up();
    await expect(letter).not.toHaveAttribute("data-held", "");
    expect(await moved(letter)).toBe(true);
    const box = await letter.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(outer.x - 1);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(outer.x + outer.width + 1);
    await expect.poll(() => moved(letter), { timeout: 10_000 }).toBe(false);
  });

  test("leaves letters where they land with returnAfter=0, until Put back", async ({ page }) => {
    const item = await open(page, "text-drop", "grab=true&returnAfter=0");
    const letter = item.locator("[data-letter]").nth(3);
    await expect(async () => {
      await letter.hover();
      await page.mouse.down();
      await expect(letter).toHaveAttribute("data-held", "", { timeout: 200 });
    }).toPass();
    await page.mouse.move(20, 20, { steps: 4 });
    await page.mouse.up();
    expect(await moved(letter)).toBe(true);
    await item.getByRole("button", { name: "Put back" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => moved(letter), { timeout: 10_000 }).toBe(false);
  });
});

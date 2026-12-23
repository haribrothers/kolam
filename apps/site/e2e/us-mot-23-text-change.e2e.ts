import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { onStage } from "./support/patches";
import { speedWhilePlaying } from "./support/speed";

async function open(page: Page, name: string, query = "") {
  await openAnimation(page, `/effects/${name}/playground?${query}`);
  const item = onStage(page, name);
  await expect(item).toBeVisible();
  return item;
}

/** The places of the letters that show a glyph instead of themselves. */
const cycling = (item: Locator) =>
  item.evaluate((root) =>
    [...root.querySelectorAll("[data-layer=base] [data-letter]")].flatMap((letter, at) =>
      [...letter.children].slice(1).some((glyph) => {
        const { visibility } = getComputedStyle(glyph);
        return visibility === "visible";
      })
        ? [at]
        : [],
    ),
  );
/** Waits until no letter has changed for half a second, so a play that starts late is over too. */
const settled = (item: Locator) =>
  expect(async () => {
    const until = Date.now() + 500;
    while (Date.now() < until) expect(await cycling(item)).toEqual([]);
  }).toPass();
/** The middle of a letter on the screen. */
const middleOf = (item: Locator, at: number) =>
  item.evaluate((root, at) => {
    const box = [...root.querySelectorAll("[data-layer=base] [data-letter]")]
      .at(at)
      ?.getBoundingClientRect();
    return {
      x: (box?.left ?? 0) + (box?.width ?? 0) / 2,
      y: (box?.top ?? 0) + (box?.height ?? 0) / 2,
    };
  }, at);

test.describe("US-MOT-23 text-decode", () => {
  test("keeps the room of its final text while it decodes", async ({ page }) => {
    const item = await open(page, "text-decode", "speed=120");
    await page.getByRole("button", { name: "Replay" }).click();
    const sizes = await item.evaluate(async (root) => {
      const seen = new Set<string>();
      const start = performance.now();
      while (performance.now() - start < 1500) {
        const box = root.getBoundingClientRect();
        seen.add(`${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
        await new Promise(requestAnimationFrame);
      }
      return [...seen];
    });
    expect(sizes).toHaveLength(1);
  });

  test("cycles only the letters within the radius of the pointer, and lands them after", async ({
    page,
  }) => {
    const item = await open(page, "text-decode", "trigger=hover&radius=60");
    await settled(item);
    const spot = await middleOf(item, 0);
    await page.mouse.move(spot.x - 4, spot.y);
    await page.mouse.move(spot.x, spot.y);
    await expect.poll(() => cycling(item)).toContain(0);
    const far = await item.evaluate(
      (root, { x, y }) =>
        [...root.querySelectorAll("[data-layer=base] [data-letter]")].flatMap((letter, at) => {
          const box = letter.getBoundingClientRect();
          const away = Math.hypot(box.left + box.width / 2 - x, box.top + box.height / 2 - y);
          return away > 60 ? [at] : [];
        }),
      spot,
    );
    expect(far.length).toBeGreaterThan(0);
    const now = await cycling(item);
    expect(now.filter((at) => far.includes(at))).toEqual([]);
    await page.mouse.move(0, 0);
    await expect.poll(() => cycling(item)).toEqual([]);
  });

  test("decodes again when it has focus and Enter is pressed, with a visible ring", async ({
    page,
  }) => {
    const item = await open(page, "text-decode", "trigger=click");
    await expect.poll(() => cycling(item)).toEqual([]);
    const target = item.getByRole("button", { name: "Theme published" });
    await target.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => cycling(item), { intervals: [20] }).not.toEqual([]);
    expect(
      await target.evaluate((element) => {
        const { outlineStyle, boxShadow } = getComputedStyle(element);
        return outlineStyle !== "none" || boxShadow !== "none";
      }),
    ).toBe(true);
  });

  test("keeps 50 fps while its static grain goes on @perf", async ({ page }) => {
    const item = await open(page, "text-decode", "effect=static&loop=true");
    await expect(item.getByRole("button", { name: "Pause the text" })).toBeVisible();
    // The grain is drawn by script, so the item itself counts as playing.
    const speed = await speedWhilePlaying(item, { while: "[data-slot=text-decode]" });
    expect(speed.fps).toBeGreaterThanOrEqual(50);
    expect(speed.longest).toBeLessThanOrEqual(50);
  });
});

for (const { name, words } of [
  { name: "word-cycle", words: "words" },
  { name: "flap-board", words: "board" },
]) {
  test.describe(`US-MOT-23 ${name}`, () => {
    const current = (item: Locator) => item.locator("> .sr-only").first().textContent();

    test("holds while the pointer is over it and goes on after", async ({ page }) => {
      const item = await open(page, name, "interval=2");
      const first = await current(item);
      await expect.poll(() => current(item)).not.toBe(first);
      await item.hover();
      const held = await current(item);
      // Longer than two turns: what is proved is that nothing changes.
      await page.waitForTimeout(4300);
      expect(await current(item)).toBe(held);
      await page.mouse.move(0, 0);
      await expect.poll(() => current(item)).not.toBe(held);
    });

    test("holds while keyboard focus is on its pause button, which pauses it", async ({ page }) => {
      const item = await open(page, name, "interval=2");
      const pause = item.getByRole("button", { name: `Pause the ${words}` });
      await pause.focus();
      await page.keyboard.press("Enter");
      await expect(item.getByRole("button", { name: `Play the ${words}` })).toBeFocused();
      const held = await current(item);
      await page.waitForTimeout(4300);
      expect(await current(item)).toBe(held);
    });

    test("keeps 50 fps through its changes @perf", async ({ page }) => {
      const item = await open(page, name, "interval=2");
      const speed = await speedWhilePlaying(item, { while: "animations" });
      expect(speed.fps).toBeGreaterThanOrEqual(50);
      expect(speed.longest).toBeLessThanOrEqual(50);
    });
  });
}

test("US-MOT-23 word-cycle keeps the widest word's width with stableWidth", async ({ page }) => {
  const widths = async (query: string) => {
    const item = await open(page, "word-cycle", `interval=2&${query}`);
    return item.evaluate(async (root) => {
      const window = root.querySelector("[aria-hidden=true]");
      const seen = new Set<number>();
      const start = performance.now();
      while (performance.now() - start < 6500) {
        seen.add(Math.round((window as HTMLElement).offsetWidth));
        await new Promise(requestAnimationFrame);
      }
      return seen.size;
    });
  };
  expect(await widths("stableWidth=true")).toBe(1);
  expect(await widths("")).toBeGreaterThan(3);
});

test.describe("US-MOT-23 flap-board on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("fits its place, with every letter inside its cell", async ({ page }) => {
    const item = await open(page, "flap-board");
    const spill = () =>
      item.evaluate((root) => {
        const over = root.scrollWidth - root.clientWidth;
        const cells = [...root.querySelectorAll("[data-cell]")].map((cell) =>
          Math.max(
            ...[...cell.querySelectorAll(":scope > :not([data-half])")].map(
              (letter) => letter.getBoundingClientRect().width - cell.getBoundingClientRect().width,
            ),
          ),
        );
        return Math.max(over, ...cells);
      });
    await expect.poll(spill).toBeLessThanOrEqual(1);
  });
});

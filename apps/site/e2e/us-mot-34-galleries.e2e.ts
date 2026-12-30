import { openAnimation } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";
import { boxOf, dragBy, expectFingerScrollsPage, inStage } from "./support/stage-scroll";
import { expect, type Locator, test } from "./support/test";

/** Orbit, marquee wall, expanding row and masonry grid: pointers, focus, layout and the dialog. */

/** Whether an element comes to rest: it is in the same place two frames running. */
const rests = (element: Locator) =>
  element.evaluate(
    (node) =>
      new Promise<boolean>((done) => {
        const before = node.getBoundingClientRect();
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const after = node.getBoundingClientRect();
            done(Math.hypot(after.x - before.x, after.y - before.y) < 0.05);
          }),
        );
      }),
  );

test.describe("US-MOT-34 Galleries", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("orbit's items go round upright, ease to rest under the pointer and go on after it", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/orbit");
    await page.mouse.move(2, 2);
    const orbit = inStage(page, "orbit");
    const item = orbit.getByRole("listitem").first();
    await expect(orbit).toHaveAttribute("data-playing", "");
    await expect.poll(() => rests(item)).toBe(false);
    const turned = await item.evaluate((node) => {
      const { b, c } = new DOMMatrix(getComputedStyle(node).transform);
      return Math.abs(b) + Math.abs(c);
    });
    expect(turned).toBeLessThan(0.001);
    await orbit.hover();
    await expect.poll(() => rests(item)).toBe(true);
    await page.mouse.move(2, 2);
    await expect.poll(() => rests(item)).toBe(false);
  });

  test("orbit can be dragged round while it is paused", async ({ page }) => {
    await openAnimation(page, "/effects/orbit");
    const orbit = inStage(page, "orbit");
    const item = orbit.getByRole("listitem").first();
    await orbit.getByRole("button", { name: "Pause" }).click();
    await expect.poll(() => rests(item)).toBe(true);
    const before = await boxOf(item);
    await dragBy(page, item, 90);
    await expect
      .poll(async () => {
        const after = await boxOf(item);
        return Math.hypot(after.x - before.x, after.y - before.y);
      })
      .toBeGreaterThan(20);
  });

  test("the marquee wall stops under the pointer, goes on after it, and stays stopped once paused", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/marquee-wall");
    await page.mouse.move(2, 2);
    const wall = inStage(page, "marquee-wall");
    await expect(wall).toHaveAttribute("data-playing", "");
    await wall.hover();
    await expect(wall).not.toHaveAttribute("data-playing");
    await page.mouse.move(2, 2);
    await expect(wall).toHaveAttribute("data-playing", "");
    await wall.getByRole("button", { name: "Pause" }).click();
    await expect(wall.getByRole("button", { name: "Play" })).toBeVisible();
    await page.mouse.move(2, 2);
    await expect(wall).not.toHaveAttribute("data-playing");
  });

  test("a click anywhere on a picture of the wall lands on that picture", async ({ page }) => {
    await openAnimation(page, "/effects/marquee-wall");
    const wall = inStage(page, "marquee-wall");
    await wall.getByRole("button", { name: "Pause" }).click();
    await page.mouse.move(2, 2);
    await expect(wall).not.toHaveAttribute("data-playing");
    // Only what is in the window can be pressed.
    await wall.evaluate((box) => box.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForTimeout(700);
    const missed = await wall.evaluate((box) => {
      const edge = box.getBoundingClientRect();
      const inside = [...box.querySelectorAll("[data-tile]")].flatMap((tile) => {
        const { left, top, width, height } = tile.getBoundingClientRect();
        const [x, y] = [left + width / 2, top + height / 2];
        const shows =
          x > edge.left + 4 && x < edge.right - 4 && y > edge.top + 4 && y < edge.bottom - 60;
        return shows ? [document.elementFromPoint(x, y)?.closest("[data-tile]") === tile] : [];
      });
      return { all: inside.length, missed: inside.filter((hit) => !hit).length };
    });
    expect(missed.all).toBeGreaterThan(6);
    expect(missed.missed).toBe(0);
  });

  test("an expanding panel widens on hover and as Tab reaches it, and the rest narrow", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/expanding-row");
    const row = inStage(page, "expanding-row");
    const panels = row.getByRole("listitem");
    const share = async (at: number) =>
      (await boxOf(panels.nth(at))).width / (await boxOf(row)).width;
    await expect.poll(() => share(0)).toBeGreaterThan(0.45);
    await panels.nth(2).hover();
    await expect.poll(() => share(2)).toBeGreaterThan(0.45);
    await expect.poll(() => share(0)).toBeLessThan(0.3);
    await page.mouse.move(2, 2);
    await panels.nth(0).getByRole("button").focus();
    await expect.poll(() => share(0)).toBeGreaterThan(0.45);
    for (let tabs = 0; tabs < 3; tabs += 1) {
      if ((await panels.nth(1).getByRole("button").getAttribute("aria-expanded")) === "true") break;
      await page.keyboard.press("Tab");
    }
    await expect.poll(() => share(1)).toBeGreaterThan(0.45);
  });

  test("the masonry grid's tiles never overlap, and move to new places when a filter changes", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/masonry-grid");
    const grid = inStage(page, "masonry-grid");
    const tiles = grid.locator("[data-tile]");
    const overlaps = () =>
      tiles.evaluateAll((all) => {
        const boxes = all.map((one) => one.getBoundingClientRect());
        return boxes.filter((a, at) =>
          boxes
            .slice(at + 1)
            .some(
              (b) =>
                a.left < b.right - 1 &&
                b.left < a.right - 1 &&
                a.top < b.bottom - 1 &&
                b.top < a.bottom - 1,
            ),
        ).length;
      });
    await expect.poll(overlaps).toBe(0);
    const all = await tiles.count();
    await page.getByTestId("stage-scroll").getByRole("radio", { name: "Hills" }).click();
    await expect.poll(() => tiles.count()).toBeLessThan(all);
    await expect.poll(overlaps).toBe(0);
  });

  test("a tile opens in a dialog, arrow keys step it, and focus comes back to the picture's tile", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/masonry-grid");
    const tiles = inStage(page, "masonry-grid").locator("[data-tile]");
    await tiles.first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/^1 of \d+$/)).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText(/^2 of \d+$/)).toBeVisible();
    await dialog.getByRole("button", { name: "Next" }).click();
    await expect(dialog.getByText(/^3 of \d+$/)).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(tiles.nth(2)).toBeFocused();
  });

  test("under reduced motion the orbit and the wall are still and have no pause button", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const name of ["orbit", "marquee-wall"]) {
      await openAnimation(page, `/effects/${name}`);
      const item = inStage(page, name);
      await expect(item).toHaveAttribute("data-still", "");
      await expect(item).not.toHaveAttribute("data-playing");
      await expect(item.getByRole("button", { name: "Pause" })).toHaveCount(0);
    }
  });

  for (const name of ["orbit", "marquee-wall"]) {
    test(`${name} keeps 50 fps with no long task @perf`, async ({ page }) => {
      await openAnimation(page, `/effects/${name}`);
      await page.mouse.move(2, 2);
      await expect(inStage(page, name)).toHaveAttribute("data-playing", "");
      const speed = await speedWhilePlaying(inStage(page, name), { while: "[data-playing]" });
      expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
      expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
  }
});

test.describe("US-MOT-34 on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the expanding row stacks its panels, and a tap opens one", async ({ page }) => {
    await openAnimation(page, "/effects/expanding-row");
    const panels = inStage(page, "expanding-row").getByRole("listitem");
    const [first, second] = [await boxOf(panels.nth(0)), await boxOf(panels.nth(1))];
    expect(second.x).toBeCloseTo(first.x, 0);
    expect(second.y).toBeGreaterThan(first.y);
    await panels.nth(1).getByRole("button").tap();
    await expect(panels.nth(1)).toHaveAttribute("data-open", "");
    await expect
      .poll(async () => (await boxOf(panels.nth(1))).height - (await boxOf(panels.nth(0))).height)
      .toBeGreaterThan(40);
  });

  test("a finger that moves up over the orbit scrolls the page", async ({ page }) => {
    await openAnimation(page, "/effects/orbit");
    await expectFingerScrollsPage(page, inStage(page, "orbit"));
  });
});

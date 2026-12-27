import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";

/** An image that comes out of dots, a trail behind the pointer, and a logo drawn in light. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const reveal = (page: Page) => stage(page).locator("[data-slot=pulli-reveal]");
const trail = (page: Page) => stage(page).locator("[data-slot=pulli-trail]");
const logo = (page: Page) => stage(page).locator("[data-slot=logo-light]");
const boxOf = async (one: Locator) => {
  await one.scrollIntoViewIfNeeded();
  const box = await one.boundingBox();
  if (!box) throw new Error("It isn't on the page.");
  return box;
};
/** Goes to a place in an element, given as shares of its width and height. */
const pointAt = async (page: Page, one: Locator, x: number, y: number) => {
  const box = await boxOf(one);
  await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 12 });
};
/** The colour of one point as the page is painted, 0 to 255 each, WebGL included. */
const paintedAt = async (page: Page, one: Locator, x: number, y: number) => {
  const box = await boxOf(one);
  const clip = { x: box.x + box.width * x - 2, y: box.y + box.height * y - 2, width: 4, height: 4 };
  return (await page.screenshot({ clip })).toString("base64");
};
/** The largest difference between two such pictures, 0 to 255 in any one colour. */
const apart = (page: Page, one: string, other: string) =>
  page.evaluate(
    async (pictures) => {
      const [a, b] = await Promise.all(
        pictures.map(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const pen = new OffscreenCanvas(image.width, image.height).getContext("2d");
          if (!pen) throw new Error("No 2D canvas.");
          pen.drawImage(image, 0, 0);
          return pen.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      return Math.max(...Array.from(a ?? [], (value, i) => Math.abs(value - (b?.[i] ?? 0))));
    },
    [one, other],
  );
const picture = async (one: Locator) => (await one.screenshot()).toString("base64");
/** Waits until two pictures in a row are the same: nothing moves any more. */
const comesToRest = async (one: Locator) => {
  let last = "";
  await expect
    .poll(async () => {
      const now = await picture(one);
      const same = now === last;
      last = now;
      return same;
    })
    .toBe(true);
};
/** How many of a 2D canvas's pixels are drawn on. */
const inked = (one: Locator) =>
  one.locator("canvas").evaluate((canvas) => {
    const { width, height } = canvas as HTMLCanvasElement;
    const pen = (canvas as HTMLCanvasElement).getContext("2d");
    if (!pen || !width || !height) return -1;
    const { data } = pen.getImageData(0, 0, width, height);
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 0) > 8) count++;
    return count;
  });
const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).include("[data-testid=playground-stage]").analyze()).violations;

test.describe("US-MOT-52 Pulli reveal", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  for (const effect of ["pulli", "stipple", "blur"]) {
    test(`${effect} clears round the pointer only, and closes again`, async ({ page }) => {
      await openAnimation(page, `/effects/pulli-reveal?effect=${effect}`);
      await expect(reveal(page)).toHaveAttribute("data-drawn", "");
      await comesToRest(reveal(page));
      const [near, far] = [
        await paintedAt(page, reveal(page), 0.3, 0.5),
        await paintedAt(page, reveal(page), 0.9, 0.5),
      ];
      await pointAt(page, reveal(page), 0.3, 0.5);
      await expect.poll(() => paintedAt(page, reveal(page), 0.3, 0.5)).not.toBe(near);
      expect(await paintedAt(page, reveal(page), 0.9, 0.5)).toBe(far);
      await page.mouse.move(2, 2);
      await expect.poll(() => paintedAt(page, reveal(page), 0.3, 0.5)).toBe(near);
    });
  }

  test("keyboard focus shows the whole image, as hovering does", async ({ page }) => {
    await openAnimation(page, "/effects/pulli-reveal?trigger=hover");
    await expect(reveal(page)).toHaveAttribute("data-drawn", "");
    await comesToRest(reveal(page));
    const corner = await paintedAt(page, reveal(page), 0.9, 0.85);
    await reveal(page).focus();
    await expect.poll(() => paintedAt(page, reveal(page), 0.9, 0.85)).not.toBe(corner);
    await comesToRest(reveal(page));
    const focused = await paintedAt(page, reveal(page), 0.9, 0.85);
    await reveal(page).blur();
    // The edge of a dot may come back a shade off, since only the part that changed is drawn again.
    const from = async (was: string) =>
      apart(page, await paintedAt(page, reveal(page), 0.9, 0.85), was);
    expect(await apart(page, focused, corner)).toBeGreaterThan(12);
    await expect.poll(() => from(corner)).toBeLessThanOrEqual(4);
    await reveal(page).hover();
    await expect.poll(() => from(focused)).toBeLessThanOrEqual(4);
  });

  test("the stages keep the frame's size and say Ready at the end", async ({ page }) => {
    await openAnimation(page, "/effects/pulli-reveal?effect=stages&trigger=hover");
    const before = await boxOf(reveal(page));
    await reveal(page).hover();
    await expect(reveal(page).getByRole("status")).toHaveText("Ready");
    expect(await boxOf(reveal(page))).toEqual(before);
  });

  test("the plain image shows under reduced motion, with its alt text", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/pulli-reveal");
    await expect(reveal(page)).toHaveAttribute("data-still", "");
    await expect(
      reveal(page).getByRole("img", { name: "A snow leopard looking straight ahead" }),
    ).toBeVisible();
    await expect(reveal(page)).not.toHaveAttribute("data-drawn");
    expect(await violations(page)).toEqual([]);
  });
});

test.describe("US-MOT-52 Pulli trail", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });
  const section = (page: Page) => trail(page).locator("xpath=..");

  for (const style of ["pulli", "thread", "glow", "swarm", "pixel", "image", "ribbon", "text"]) {
    test(`${style} draws behind the pointer and is gone once it rests`, async ({ page }) => {
      await openAnimation(page, `/effects/pulli-trail?style=${style}`);
      await pointAt(page, section(page), 0.2, 0.2);
      const box = await boxOf(section(page));
      let drawn = 0;
      for (let step = 1; step <= 20; step++) {
        await page.mouse.move(box.x + box.width * (0.2 + step * 0.03), box.y + box.height * 0.25);
        drawn = Math.max(drawn, await inked(trail(page)));
      }
      expect(drawn).toBeGreaterThan(20);
      await expect.poll(() => inked(trail(page))).toBe(0);
    });
  }

  for (const style of ["smoke", "blob"]) {
    test(`${style} changes what is painted and clears again`, async ({ page }) => {
      await openAnimation(page, `/effects/pulli-trail?style=${style}`);
      await page.mouse.move(2, 2);
      await comesToRest(section(page));
      const empty = await picture(section(page));
      await pointAt(page, section(page), 0.2, 0.2);
      await pointAt(page, section(page), 0.7, 0.25);
      expect(await picture(section(page))).not.toBe(empty);
      await page.mouse.move(2, 2);
      await expect.poll(() => picture(section(page)), { timeout: 10_000 }).toBe(empty);
    });
  }

  test("the hairlines stay where the pointer rests and leave with it", async ({ page }) => {
    await openAnimation(page, "/effects/pulli-trail?style=cross");
    await pointAt(page, section(page), 0.3, 0.3);
    await expect.poll(() => inked(trail(page))).toBeGreaterThan(100);
    await comesToRest(section(page));
    expect(await inked(trail(page))).toBeGreaterThan(100);
    await page.mouse.move(2, 2);
    await expect.poll(() => inked(trail(page))).toBe(0);
  });

  test("the system cursor stays, and the button under the trail takes its click", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/pulli-trail?style=blob");
    const button = section(page).getByRole("button", { name: "Book a room" });
    await button.hover();
    await expect(section(page)).not.toHaveCSS("cursor", "none");
    await expect(trail(page)).toHaveCSS("pointer-events", "none");
    await button.click();
    await expect(button).toBeFocused();
  });

  test("nothing is drawn under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/pulli-trail");
    await comesToRest(section(page));
    const empty = await picture(section(page));
    await pointAt(page, section(page), 0.8, 0.2);
    expect(await picture(section(page))).toBe(empty);
  });
});

test.describe("US-MOT-52 Logo light", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });
  /** Its drawing is there, by the style that was asked for and not by the one it falls back to. */
  const isDrawn = async (page: Page) => {
    await expect(logo(page)).toHaveAttribute("data-drawn", "");
    await expect(logo(page)).not.toHaveAttribute("data-fallback");
  };

  for (const style of ["trace", "glow", "liquid", "jelly", "blur"]) {
    test(`${style} answers the pointer`, async ({ page }) => {
      await openAnimation(page, `/effects/logo-light?style=${style}&intro=false`);
      await isDrawn(page);
      const seen = new Set<string>();
      for (const [x, y] of [
        [0.2, 0.25],
        [0.75, 0.7],
      ] as const) {
        await pointAt(page, logo(page), x, y);
        seen.add(await picture(logo(page)));
      }
      expect(seen.size).toBe(2);
    });
  }

  test("jelly that is pulled stretches past its own edge, then wobbles back to rest", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/logo-light?style=jelly&intro=false");
    await isDrawn(page);
    await page.mouse.move(2, 2);
    await comesToRest(logo(page));
    const whole = await picture(logo(page));
    await pointAt(page, logo(page), 0.2, 0.2);
    await page.mouse.down();
    await pointAt(page, logo(page), 0.05, 0.05);
    await expect.poll(() => picture(logo(page))).not.toBe(whole);
    await page.mouse.up();
    await page.mouse.move(2, 2);
    await comesToRest(logo(page));
  });

  test("it has its name with a logo and with words, and no axe violations", async ({ page }) => {
    await openAnimation(page, "/effects/logo-light");
    await expect(stage(page).getByRole("img", { name: "Banyan House" })).toBeVisible();
    await openAnimation(page, "/effects/logo-light?text=Kolam");
    await expect(stage(page).getByRole("img", { name: "Kolam" })).toBeVisible();
    await isDrawn(page);
    expect(await violations(page)).toEqual([]);
  });

  test("the finished logo stands still under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/logo-light?style=spark");
    await expect(logo(page)).toHaveAttribute("data-still", "");
    await comesToRest(logo(page));
    const whole = await picture(logo(page));
    await pointAt(page, logo(page), 0.5, 0.4);
    expect(await picture(logo(page))).toBe(whole);
  });

  for (const style of ["spark", "liquid"]) {
    test(`${style} keeps 50 fps with no long task @perf`, async ({ page }) => {
      await openAnimation(page, `/effects/logo-light?style=${style}&intro=false`);
      await isDrawn(page);
      const speed = await speedWhilePlaying(logo(page), { while: "[data-drawn]" });
      expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
      expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
  }
});

test.describe("US-MOT-52 On a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the image is whole and the logo finished, with nothing drawn over them", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/pulli-reveal");
    await expect(reveal(page).getByRole("img").first()).toBeVisible();
    await expect(reveal(page)).not.toHaveAttribute("data-drawn");
    await openAnimation(page, "/effects/logo-light?style=liquid");
    await expect(logo(page)).toBeVisible();
    await expect(logo(page)).not.toHaveAttribute("data-drawn");
  });
});

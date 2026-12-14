import { expect, type Locator, type Page, test } from "@playwright/test";

const carousel = (page: Page, name: string) => page.getByRole("region", { name });
const viewport = (region: Locator) => region.locator("[data-slot=carousel-viewport]");
const status = (region: Locator) => region.locator("[aria-live]");

/** How far the given slide's start sits from the viewport's start, in px. */
const offset = (region: Locator, n: number) =>
  viewport(region).evaluate((el, index) => {
    const slide = el.children[index] as HTMLElement;
    return Math.round(slide.getBoundingClientRect().left - el.getBoundingClientRect().left);
  }, n - 1);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-23 Carousel (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/carousel?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('moves to the next slide with Right and announces "Slide 2 of 4"', async ({ page }) => {
      const region = carousel(page, "Featured customers");
      await expect(region).toHaveAttribute("aria-roledescription", "carousel");
      await region.getByRole("button", { name: "Next slide" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(status(region)).toHaveText("Slide 2 of 4");
      await expect(status(region)).toHaveAttribute("aria-live", "polite");
      await expect.poll(() => offset(region, 2)).toBe(0);
      await page.keyboard.press("ArrowLeft");
      await expect(status(region)).toHaveText("Slide 1 of 4");
      await expect.poll(() => offset(region, 1)).toBe(0);
    });

    test("moves with the arrows when the slides themselves have focus", async ({ page }) => {
      const region = carousel(page, "Featured customers");
      await viewport(region).focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await expect(status(region)).toHaveText("Slide 3 of 4");
      await expect.poll(() => offset(region, 3)).toBe(0);
    });

    test("has dots that are buttons and mark the current slide", async ({ page }) => {
      const region = carousel(page, "Featured customers");
      const dots = region.getByRole("button", { name: /^Go to slide/ });
      await expect(dots).toHaveCount(4);
      await region.getByRole("button", { name: "Go to slide 4" }).click();
      await expect(region.getByRole("button", { name: "Go to slide 4" })).toHaveAttribute(
        "aria-current",
        "true",
      );
      await expect.poll(() => offset(region, 4)).toBe(0);
      await expect(region.getByRole("button", { name: "Next slide" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });

    test("snaps a partial scroll onto the nearest slide and follows it", async ({ page }) => {
      const region = carousel(page, "Featured customers");
      const width = await viewport(region).evaluate((el) => el.clientWidth);
      await viewport(region).evaluate((el, by) => el.scrollBy({ left: by }), width * 0.7);
      await expect.poll(() => offset(region, 2)).toBe(0);
      await expect(region.getByRole("button", { name: "Go to slide 2" })).toHaveAttribute(
        "aria-current",
        "true",
      );
    });

    test("shows two slides per view when asked", async ({ page }) => {
      const region = carousel(page, "Customer gallery");
      const widths = await viewport(region).evaluate((el) => {
        const [a, b] = Array.from(el.children) as HTMLElement[];
        return [a?.offsetWidth ?? 0, b?.offsetWidth ?? 0, el.clientWidth];
      });
      expect(widths[0]).toBe(widths[1]);
      expect((widths[0] ?? 0) * 2).toBeLessThanOrEqual(widths[2] ?? 0);
      await expect(region.getByRole("button", { name: /^Go to slide/ })).toHaveCount(5);
    });

    test("autoplay moves on, stops while hovered, and has a pause button", async ({ page }) => {
      const region = carousel(page, "Highlights");
      await expect(region.getByRole("button", { name: "Pause slides" })).toBeVisible();
      await expect(status(region)).toHaveAttribute("aria-live", "off");
      await expect(status(region)).toHaveText("Slide 2 of 4", { timeout: 5000 });
      await viewport(region).hover();
      const held = await status(region).textContent();
      await page.waitForTimeout(3500);
      await expect(status(region)).toHaveText(held ?? "");
      await page.mouse.move(0, 0);
      await region.getByRole("button", { name: "Pause slides" }).click();
      await expect(region.getByRole("button", { name: "Play slides" })).toBeVisible();
    });

    test("autoplay stops while focus is inside", async ({ page }) => {
      const region = carousel(page, "Highlights");
      await region.getByRole("button", { name: "Next slide" }).focus();
      const held = await status(region).textContent();
      await page.waitForTimeout(3500);
      await expect(status(region)).toHaveText(held ?? "");
    });
  });

  test.describe(`US-CMP-23 Carousel with reduced motion (${primitives})`, () => {
    test.use({ reducedMotion: "reduce" });

    test("never starts autoplay and jumps between slides without animating", async ({ page }) => {
      await page.goto(`/preview/carousel?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const region = carousel(page, "Highlights");
      await expect(region.getByRole("button", { name: "Play slides" })).toBeVisible();
      await page.waitForTimeout(3500);
      await expect(status(region)).toHaveText("Slide 1 of 4");
      const featured = carousel(page, "Featured customers");
      expect(await viewport(featured).evaluate((el) => getComputedStyle(el).scrollBehavior)).toBe(
        "auto",
      );
      await featured.getByRole("button", { name: "Next slide" }).click();
      // Without smooth scrolling the slide is in place at once.
      expect(await offset(featured, 2)).toBe(0);
    });
  });

  test.describe(`US-CMP-23 Carousel on a touch screen (${primitives})`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("swipes to the next slide", async ({ page }) => {
      await page.goto(`/preview/carousel?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const region = carousel(page, "Featured customers");
      // The swipe is sent at screen coordinates, so the slides must be on screen first.
      await viewport(region).scrollIntoViewIfNeeded();
      // Measure once the page has stopped moving, so the touch lands on the slides.
      let box = await viewport(region).boundingBox();
      await expect
        .poll(async () => {
          const next = await viewport(region).boundingBox();
          const settled = next !== null && box !== null && next.y === box.y && next.x === box.x;
          box = next;
          return settled;
        })
        .toBe(true);
      if (!box) throw new Error("no viewport");
      // Raw touch events: Linux headless Chrome ignores a synthesized touch scroll gesture.
      const cdp = await page.context().newCDPSession(page);
      const y = Math.round(box.y + box.height / 2);
      const start = Math.round(box.x + box.width * 0.8);
      const distance = Math.round(box.width * 0.6);
      const swipe = async () => {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x: start, y }],
        });
        for (let step = 1; step <= 20; step++) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: start - Math.round((distance * step) / 20), y }],
          });
          await page.waitForTimeout(16);
        }
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      };
      // On a loaded machine the browser can see only part of the gesture, scroll a little and
      // snap back to the first slide; the swipe is sent again then, up to three times.
      const landed = () => status(region).textContent();
      for (let attempt = 0; attempt < 3; attempt++) {
        await swipe();
        const moved = await expect
          .poll(landed, { timeout: 2000 })
          .toBe("Slide 2 of 4")
          .then(
            () => true,
            () => false,
          );
        if (moved) break;
      }
      await expect(status(region)).toHaveText("Slide 2 of 4");
      await expect.poll(() => offset(region, 2)).toBe(0);
    });
  });
}

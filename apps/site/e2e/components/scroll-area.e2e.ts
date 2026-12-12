import { expect, type Locator, type Page, test } from "@playwright/test";

const scrollTop = (page: Page) =>
  page.getByTestId("releases").evaluate((el) => (el as HTMLElement).scrollTop);

/** Waits for a key's smooth scroll to finish, then gives the resting position. */
async function settledScroll(page: Page): Promise<number> {
  let last = -1;
  await expect
    .poll(async () => {
      const previous = last;
      await page.waitForTimeout(150);
      last = await scrollTop(page);
      return last === previous && last > 0;
    })
    .toBe(true);
  return last;
}

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-29 ScrollArea (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/scroll-area?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("takes focus with Tab when its content overflows, and arrows and Page keys scroll it", async ({
      page,
    }) => {
      const viewport = page.getByTestId("releases");
      await expect(viewport).toHaveAttribute("tabindex", "0");
      await page.locator("body").focus();
      await page.keyboard.press("Tab");
      await expect(viewport).toBeFocused();
      await expect(page.getByRole("region", { name: "Releases" })).toBeFocused();
      expect(await viewport.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
      expect(await scrollTop(page)).toBe(0);
      await page.keyboard.press("ArrowDown");
      const afterArrow = await settledScroll(page);
      expect(afterArrow).toBeGreaterThan(0);
      await page.keyboard.press("PageDown");
      const afterPage = await settledScroll(page);
      expect(afterPage).toBeGreaterThan(afterArrow + 50);
      await page.keyboard.press("End");
      await settledScroll(page);
      expect(
        await viewport.evaluate(
          (el) => el.scrollHeight - el.clientHeight - (el as HTMLElement).scrollTop,
        ),
      ).toBeLessThan(1);
    });

    test("stays out of the Tab order when nothing overflows", async ({ page }) => {
      await expect(page.getByTestId("short")).not.toHaveAttribute("tabindex", "0");
      await expect(page.getByTestId("short")).not.toHaveAttribute("data-fade-bottom");
    });

    test("the thumb grows from 6 to 10 px under the pointer, 2 px from the edge at rest", async ({
      page,
    }) => {
      const scrollbar = page
        .getByTestId("releases")
        .locator("xpath=..")
        .locator("[data-slot=scroll-area-scrollbar][data-orientation=vertical]");
      const thumb = scrollbar.locator(":scope > *").first();
      const width = () => thumb.evaluate((el) => el.getBoundingClientRect().width);
      const gap = () =>
        scrollbar.evaluate((el) => {
          const bar = el.getBoundingClientRect();
          const knob = (el.firstElementChild as HTMLElement).getBoundingClientRect();
          return Math.round(bar.right - knob.right);
        });
      await expect.poll(width).toBe(6);
      expect(await gap()).toBe(2);
      await scrollbar.hover();
      await expect.poll(width).toBe(10);
      await page.mouse.move(0, 0);
      await expect.poll(width).toBe(6);
    });

    test("fades an edge while there is more content past it", async ({ page }) => {
      const viewport = page.getByTestId("releases");
      const mask = () => viewport.evaluate((el) => getComputedStyle(el).maskImage);
      await expect(viewport).toHaveAttribute("data-fade-bottom", "");
      await expect(viewport).not.toHaveAttribute("data-fade-top");
      expect(await mask()).toContain("linear-gradient");
      await viewport.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await expect(viewport).toHaveAttribute("data-fade-top", "");
      await expect(viewport).not.toHaveAttribute("data-fade-bottom");
      await viewport.evaluate((el) => {
        el.scrollTop = 120;
      });
      await expect(viewport).toHaveAttribute("data-fade-top", "");
      await expect(viewport).toHaveAttribute("data-fade-bottom", "");

      const categories = page.getByTestId("categories");
      await expect(categories).toHaveAttribute("data-fade-right", "");
      await expect(categories).not.toHaveAttribute("data-fade-left");
    });

    /** The light-mode scroll area, its vertical scrollbar and thumb. */
    async function lightArea(page: Page) {
      await page.emulateMedia({ colorScheme: "light" });
      await page.reload();
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const area = page.getByTestId("releases").locator("xpath=..");
      const scrollbar = area.locator(
        "[data-slot=scroll-area-scrollbar][data-orientation=vertical]",
      );
      const thumb = scrollbar.locator(":scope > *").first();
      return { area, scrollbar, thumb };
    }

    /** Presses the thumb and drags it a little, leaving the button down. */
    async function dragThumb(page: Page, thumb: Locator) {
      const box = await thumb.boundingBox();
      if (!box) throw new Error("The thumb is not shown");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 20, { steps: 4 });
    }

    test("the thumb and track read the theme's scrollbar tokens on the page's surface", async ({
      page,
    }) => {
      const { scrollbar, thumb } = await lightArea(page);
      const is = (target: Locator, token: `--${string}`) => async () =>
        (await painted(target)).join() === (await paintedToken(target, token)).join();

      await expect.poll(is(thumb, "--scrollbar-thumb")).toBe(true);
      // The track is transparent at rest.
      expect((await painted(scrollbar))[3]).toBe(0);

      await scrollbar.hover();
      await expect.poll(is(thumb, "--scrollbar-thumb-hover")).toBe(true);
      await expect.poll(is(scrollbar, "--scrollbar-track")).toBe(true);
      expect((await painted(scrollbar))[3]).toBeGreaterThan(0);

      // Dragging keeps the hover colour, never lighter.
      await dragThumb(page, thumb);
      await expect.poll(is(thumb, "--scrollbar-thumb-hover")).toBe(true);
      await page.mouse.up();
    });

    test("on a code panel the thumb is the text colour at 35 and 55% on a transparent track, in light mode", async ({
      page,
    }) => {
      const { area, scrollbar, thumb } = await lightArea(page);
      // A code panel: dark in both modes, light text.
      await area.evaluate((el) => {
        el.classList.add("bg-code-surface", "text-code-text");
      });
      const textAt = (percent: number) => async () => {
        const [red = 0, green = 0, blue = 0, alpha = 0] = await painted(thumb);
        const [textRed = 0, textGreen = 0, textBlue = 0] = await paintedText(area);
        return (
          Math.abs(red - textRed) <= 2 &&
          Math.abs(green - textGreen) <= 2 &&
          Math.abs(blue - textBlue) <= 2 &&
          Math.min(red, green, blue) >= 200 &&
          Math.abs(alpha - Math.round((255 * percent) / 100)) <= 2
        );
      };

      await expect.poll(textAt(35)).toBe(true);
      expect((await painted(scrollbar))[3]).toBe(0);

      await scrollbar.hover();
      await expect.poll(textAt(55)).toBe(true);
      expect((await painted(scrollbar))[3]).toBe(0);

      await dragThumb(page, thumb);
      await expect.poll(textAt(55)).toBe(true);
      expect((await painted(scrollbar))[3]).toBe(0);
      await page.mouse.up();
    });
  });
}

/**
 * A colour as the browser paints it, as red, green, blue and alpha bytes: an element's background,
 * its text colour, or a token as it resolves on the element.
 */
const paintedColour = (target: Locator, what: "background" | "text" | `--${string}`) =>
  target.evaluate((el, what) => {
    let colour = getComputedStyle(el).backgroundColor;
    if (what === "text") colour = getComputedStyle(el).color;
    else if (what !== "background") {
      const probe = document.createElement("span");
      probe.style.background = `var(${what})`;
      el.appendChild(probe);
      colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
    }
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    return Array.from(context.getImageData(0, 0, 1, 1).data);
  }, what);

const painted = (target: Locator) => paintedColour(target, "background");
const paintedText = (target: Locator) => paintedColour(target, "text");
const paintedToken = (target: Locator, token: `--${string}`) => paintedColour(target, token);

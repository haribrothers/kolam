import { expect, type Page, test } from "@playwright/test";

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
  });
}

import { expect, type Page, test } from "@playwright/test";

const panel = (page: Page) =>
  page
    .locator("[data-slot=sheet-content]")
    .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);

const sizes = { sm: 360, md: 480, lg: 640 } as const;
const sides = ["right", "left", "top", "bottom"] as const;

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-13 Sheet (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/sheet?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    for (const side of sides) {
      test(`slides from the ${side} at 360, 480 and 640 px`, async ({ page }) => {
        const viewport = page.viewportSize() as { width: number; height: number };
        await page.getByRole("combobox", { name: "Side" }).selectOption(side);
        for (const [size, px] of Object.entries(sizes)) {
          await page.getByRole("combobox", { name: "Size" }).selectOption(size);
          await page.getByRole("button", { name: "Open sheet" }).click();
          await expect(page.getByRole("dialog", { name: "Details" })).toBeVisible();
          // Wait for the slide to settle.
          await expect
            .poll(async () => {
              const r = await panel(page);
              return [r.left, r.top, r.right, r.bottom].map(Math.round).join(",");
            })
            .toBe(
              {
                right: [viewport.width - px, 0, viewport.width, viewport.height],
                left: [0, 0, px, viewport.height],
                top: [0, 0, viewport.width, px],
                bottom: [0, viewport.height - px, viewport.width, viewport.height],
              }[side].join(","),
            );
          await page.keyboard.press("Escape");
          await expect(page.getByRole("dialog")).toBeHidden();
        }
      });
    }

    test("starts off screen on its side and slides in", async ({ page }) => {
      const lefts = await page.evaluate(async () => {
        const button = [...document.querySelectorAll("button")].find(
          (b) => b.textContent === "View order",
        );
        button?.click();
        const seen: number[] = [];
        for (let i = 0; i < 30; i++) {
          await new Promise(requestAnimationFrame);
          const sheet = document.querySelector("[data-slot=sheet-content]");
          if (sheet) seen.push(Math.round(sheet.getBoundingClientRect().left));
        }
        return seen;
      });
      const viewport = page.viewportSize() as { width: number };
      expect(Math.max(...lefts)).toBeGreaterThan(viewport.width - 360);
      expect(lefts.at(-1)).toBe(viewport.width - 360);
    });

    test("fades instead of sliding with reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.getByRole("button", { name: "View order" }).click();
      const sheet = page.locator("[data-slot=sheet-content]");
      await expect(sheet).toBeVisible();
      const style = await sheet.evaluate((el) => {
        const s = getComputedStyle(el);
        return { property: s.transitionProperty, duration: s.transitionDuration };
      });
      expect(style.property).toBe("opacity");
      expect(style.duration).toBe("0.12s");
    });

    test("wraps Tab from the last control to the first one inside the sheet", async ({ page }) => {
      await page.getByRole("button", { name: "View order" }).click();
      const sheet = page.getByRole("dialog", { name: /Order #1042/ });
      await expect(sheet).toBeVisible();
      const close = sheet.getByRole("button", { name: "Close", exact: true });
      await close.focus();
      await page.keyboard.press("Tab");
      await expect(sheet.getByRole("textbox", { name: "Note for the courier" })).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(close).toBeFocused();
    });

    test("keeps the page still, and Esc closes it and returns focus", async ({ page }) => {
      await page.evaluate(() => {
        document.body.style.minHeight = "3000px";
      });
      const trigger = page.getByRole("button", { name: "View order" });
      await trigger.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.mouse.move(100, 300);
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  });
}

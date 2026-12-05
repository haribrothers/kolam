import { expect, type Page, test } from "@playwright/test";

const box = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);

/** Whether keyboard focus is inside the open dialog. */
const focusInside = (page: Page) =>
  page.evaluate(() => Boolean(document.activeElement?.closest("[role=dialog]")));

/**
 * Opens a dialog by clicking its trigger in the page, then samples the panel's scale and opacity
 * for a few frames while it animates in.
 */
function sampleOpening(page: Page, trigger: string) {
  return page.evaluate(async (name) => {
    const button = [...document.querySelectorAll("button")].find((b) => b.textContent === name);
    button?.click();
    const frames: { scale: string; opacity: number }[] = [];
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame);
      const panel = document.querySelector("[data-slot=dialog-content]");
      if (panel) {
        const style = getComputedStyle(panel);
        frames.push({ scale: style.scale, opacity: Number(style.opacity) });
      }
    }
    return frames;
  }, trigger);
}

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-12 Dialog (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/dialog?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("moves focus inside, makes the page behind inert and stops it scrolling", async ({
      page,
    }) => {
      // A page long enough to scroll.
      await page.evaluate(() => {
        document.body.style.minHeight = "3000px";
      });
      const outside = await box(page, "button:text-is('Read the licence')");
      await page.getByRole("button", { name: "Rename project" }).click();
      const dialog = page.getByRole("dialog", { name: "Rename project" });
      await expect(dialog).toBeVisible();
      await expect.poll(() => focusInside(page)).toBe(true);
      // The page behind leaves the accessibility tree and the scrim takes its clicks.
      await expect(page.getByRole("button", { name: "Read the licence" })).toHaveCount(0);
      const hit = await page.evaluate(
        ({ x, y }) => document.elementFromPoint(x, y)?.getAttribute("data-slot") ?? "",
        { x: outside.x + outside.width / 2, y: outside.y + outside.height / 2 },
      );
      expect(hit).toBe("dialog-backdrop");
      await page.mouse.move(640, 40);
      await page.mouse.wheel(0, 800);
      await page.keyboard.press("PageDown");
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test("keeps Tab inside the dialog", async ({ page }) => {
      await page.getByRole("button", { name: "Rename project" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      // Focus may pass through an edge guard for a moment before it wraps.
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press("Tab");
        await expect.poll(() => focusInside(page)).toBe(true);
      }
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press("Shift+Tab");
        await expect.poll(() => focusInside(page)).toBe(true);
      }
    });

    test("closes on Esc and returns focus to the trigger", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Rename project" });
      await trigger.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("saves from the form and closes", async ({ page }) => {
      await page.getByRole("button", { name: "Rename project" }).click();
      const name = page.getByRole("textbox", { name: "Name" });
      await name.fill("Acme reports");
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page.getByTestId("project-name")).toHaveText("Acme reports");
    });

    for (const [label, width] of [
      ["Small dialog", 400],
      ["Medium dialog", 520],
      ["Large dialog", 720],
    ] as const) {
      test(`${label} is ${width} px wide`, async ({ page }) => {
        await page.getByRole("button", { name: label }).click();
        await expect(page.getByRole("dialog", { name: label })).toBeVisible();
        await expect
          .poll(async () => Math.round((await box(page, "[data-slot=dialog-content]")).width))
          .toBe(width);
      });
    }

    test("the full-screen dialog covers the viewport", async ({ page }) => {
      await page.getByRole("button", { name: "Full-screen dialog" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      const viewport = page.viewportSize() as { width: number; height: number };
      await expect
        .poll(async () => {
          const panel = await box(page, "[data-slot=dialog-content]");
          return [Math.round(panel.x), Math.round(panel.y), panel.width, panel.height];
        })
        .toEqual([0, 0, viewport.width, viewport.height]);
    });

    test("scrolls a long body between a fixed header and footer", async ({ page }) => {
      await page.getByRole("button", { name: "Read the licence" }).click();
      const dialog = page.getByRole("dialog", { name: "Licence terms" });
      await expect(dialog).toBeVisible();
      const body = page.locator("[data-slot=dialog-body]");
      await expect(body).toHaveAttribute("data-scrollable", "");
      const agree = page.getByRole("button", { name: "I agree" });
      // Wait for the opening animation to finish.
      let last = "";
      await expect
        .poll(
          async () => {
            const now = JSON.stringify(await agree.boundingBox());
            const still = now === last;
            last = now;
            return still;
          },
          { intervals: [150] },
        )
        .toBe(true);
      const before = await agree.boundingBox();
      await body.evaluate((el) => el.scrollTo(0, el.scrollHeight));
      expect(await agree.boundingBox()).toEqual(before);
      await expect(page.getByRole("heading", { name: "Licence terms" })).toBeInViewport();
    });

    test("fades in with a scale from 98 %", async ({ page }) => {
      const frames = await sampleOpening(page, "Rename project");
      const scales = frames.map((f) => Number.parseFloat(f.scale)).filter((s) => !Number.isNaN(s));
      expect(Math.min(...scales)).toBeLessThan(1);
      expect(Math.min(...scales)).toBeGreaterThanOrEqual(0.98);
    });

    test("fades in with no scale when reduced motion is on", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const frames = await sampleOpening(page, "Rename project");
      expect(frames.length).toBeGreaterThan(0);
      expect(frames.every((f) => f.scale === "none" || f.scale === "1")).toBe(true);
      expect(Math.min(...frames.map((f) => f.opacity))).toBeLessThan(1);
    });

    test("stacks a nested dialog, and Esc closes only the top one", async ({ page }) => {
      await page.getByRole("button", { name: "Edit page" }).click();
      // Each dialog is ready once focus has moved into it.
      const nestedTrigger = page.getByRole("button", { name: "Pick a colour" });
      await expect(nestedTrigger).toBeFocused();
      await nestedTrigger.click();
      const nested = page.getByRole("dialog", { name: "Pick a colour" });
      await expect(nested).toBeVisible();
      // Once focus is inside, the nested dialog is the top one.
      await expect(nested.getByRole("button", { name: "Back" })).toBeFocused();
      // Radix registers a new layer for Esc a moment after it takes focus; a person never
      // presses Esc that fast.
      await page.waitForTimeout(400);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Pick a colour" })).toBeHidden();
      await expect(page.getByRole("dialog", { name: "Edit page" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  });

  test.describe(`US-CMP-12 Dialog on a phone (${primitives})`, () => {
    test.use({ viewport: { width: 375, height: 700 }, hasTouch: true });

    test('opens as a bottom drawer under 640 px with adaptive="auto"', async ({ page }) => {
      await page.goto(`/preview/dialog?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const trigger = page.getByRole("button", { name: "Rename project" });
      await trigger.click();
      const dialog = page.getByRole("dialog", { name: "Rename project" });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute("data-slot", "drawer-content");
      await expect
        .poll(async () => {
          const panel = await box(page, "[data-slot=drawer-content]");
          return [Math.round(panel.left), Math.round(panel.width), Math.round(panel.bottom)];
        })
        .toEqual([0, 375, 700]);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  });
}

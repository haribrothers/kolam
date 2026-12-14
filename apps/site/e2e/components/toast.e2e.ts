import { expect, type Page, test } from "@playwright/test";

const toasts = (page: Page) => page.locator("[data-slot=toaster] [data-slot=toast]");
const toastTitled = (page: Page, title: string) =>
  toasts(page).filter({ has: page.locator("[data-slot=toast-title]", { hasText: title }) });

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-24 Toast (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/toast?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("closes after 5 seconds when nothing interacts with it", async ({ page }) => {
      await page.getByRole("button", { name: "Save changes" }).click();
      const saved = toastTitled(page, "Changes saved");
      await expect(saved).toBeVisible();
      await expect(saved).toContainText("Your theme is live.");
      await page.waitForTimeout(4500);
      await expect(saved).toBeVisible();
      await expect(saved).toHaveCount(0, { timeout: 1500 });
    });

    test("is 360 px wide, slides up 8 px and fades in", async ({ page }) => {
      const frames = await page.evaluate(async () => {
        const button = [...document.querySelectorAll("button")].find(
          (b) => b.textContent === "Save changes",
        ) as HTMLButtonElement;
        button.click();
        const seen: { top: number; opacity: number; width: number }[] = [];
        const start = performance.now();
        await new Promise<void>((resolve) => {
          const step = () => {
            const toast = document.querySelector("[data-slot=toaster] [data-slot=toast]");
            if (toast) {
              seen.push({
                top: toast.getBoundingClientRect().top,
                opacity: Number(getComputedStyle(toast).opacity),
                width: toast.getBoundingClientRect().width,
              });
            }
            if (performance.now() - start < 800) requestAnimationFrame(step);
            else resolve();
          };
          requestAnimationFrame(step);
        });
        return seen;
      });
      const first = frames[0] as (typeof frames)[number];
      const last = frames[frames.length - 1] as (typeof frames)[number];
      expect(last.width).toBe(360);
      expect(first.top - last.top).toBeGreaterThan(2);
      expect(first.top - last.top).toBeLessThanOrEqual(8.5);
      expect(first.opacity).toBeLessThan(1);
      expect(last.opacity).toBe(1);
    });

    test("is announced politely in a live region", async ({ page }) => {
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(
        page.locator('[aria-live="polite"]').filter({ hasText: "Changes saved" }),
      ).not.toHaveCount(0);
    });

    test("stays until acted on when it has an action and no duration", async ({ page }) => {
      await page.getByRole("button", { name: "Upload logo" }).click();
      const failed = toastTitled(page, "Couldn't upload logo.png");
      await expect(failed).toBeVisible();
      await page.waitForTimeout(6000);
      await expect(failed).toBeVisible();
      await failed.getByRole("button", { name: "Retry", includeHidden: true }).click();
      await expect(failed).toHaveCount(0);
      await expect(toastTitled(page, "Upload restarted")).toBeVisible();
    });

    test("merges the same toast raised within 1 second and restarts its timer", async ({
      page,
    }) => {
      const save = page.getByRole("button", { name: "Save changes" });
      await save.click();
      await page.waitForTimeout(800);
      await save.click();
      await expect(toastTitled(page, "Changes saved")).toHaveCount(1);
      await page.waitForTimeout(4600);
      await expect(toastTitled(page, "Changes saved")).toHaveCount(1);
      await expect(toastTitled(page, "Changes saved")).toHaveCount(0, { timeout: 1500 });
    });

    test("pauses while hovered", async ({ page }) => {
      await page.getByRole("button", { name: "Save changes" }).click();
      const saved = toastTitled(page, "Changes saved");
      await saved.hover();
      await page.waitForTimeout(6500);
      await expect(saved).toBeVisible();
      await page.mouse.move(5, 5);
      await expect(saved).toHaveCount(0, { timeout: 7000 });
    });

    for (const [name, press] of [
      ["F6", "F6"],
      ["Alt + T", "Alt+KeyT"],
    ] as const) {
      test(`moves focus into the region with ${name} and pauses while focused`, async ({
        page,
      }) => {
        await page.getByRole("button", { name: "Save changes" }).click();
        await expect(toastTitled(page, "Changes saved")).toBeVisible();
        await page.keyboard.press(press);
        expect(
          await page.evaluate(() =>
            Boolean(document.activeElement?.closest("[data-slot=toaster]")),
          ),
        ).toBe(true);
        await page.waitForTimeout(6000);
        await expect(toastTitled(page, "Changes saved")).toBeVisible();
      });
    }

    test("turns the loading toast into the success message", async ({ page }) => {
      await page.getByRole("button", { name: "Publish theme" }).click();
      await expect(toastTitled(page, "Publishing theme…")).toBeVisible();
      await expect(toastTitled(page, "Theme published")).toBeVisible({ timeout: 4000 });
      await expect(toasts(page)).toHaveCount(1);
      await expect(toastTitled(page, "Theme published")).toHaveAttribute("data-variant", "success");
    });

    test("turns the loading toast into the error message", async ({ page }) => {
      await page.getByRole("button", { name: "Publish offline" }).click();
      await expect(toastTitled(page, "Publishing theme…")).toBeVisible();
      await expect(toastTitled(page, "Couldn’t publish the theme.")).toBeVisible({ timeout: 4000 });
      await expect(toasts(page)).toHaveCount(1);
    });

    test("shows 3 at most, newest in front at 100%, then 94% and 88%", async ({ page }) => {
      const invite = page.getByRole("button", { name: "Invite member" });
      for (let i = 0; i < 4; i += 1) await invite.click();
      await expect(toasts(page)).toHaveCount(4);
      await page.waitForTimeout(600);
      const shown = await toasts(page).evaluateAll((elements) =>
        elements.map((el) => ({
          title: el.querySelector("[data-slot=toast-title]")?.textContent,
          width: Math.round(el.getBoundingClientRect().width * 10) / 10,
          opacity: getComputedStyle(el).opacity,
          z: Number(getComputedStyle(el).zIndex),
        })),
      );
      const byTitle = Object.fromEntries(shown.map((t) => [t.title, t]));
      expect(byTitle["4 members invited"]?.width).toBe(360);
      expect(byTitle["3 members invited"]?.width).toBe(338.4);
      expect(byTitle["2 members invited"]?.width).toBe(316.8);
      expect(byTitle["1 member invited"]?.opacity).toBe("0");
      expect(byTitle["4 members invited"]?.z).toBeGreaterThan(byTitle["3 members invited"]?.z ?? 0);
      // The newest is the one in front: it is what sits under the stack's centre.
      const front = await toastTitled(page, "4 members invited").evaluate((el) => {
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.bottom - 4);
        return el.contains(hit);
      });
      expect(front).toBe(true);
    });
  });

  test.describe(`US-CMP-24 Toast with reduced motion (${primitives})`, () => {
    test("fades in place without sliding", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/preview/toast?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await page.getByRole("button", { name: "Save changes" }).click();
      const saved = toastTitled(page, "Changes saved");
      await expect(saved).toBeVisible();
      expect(
        await saved.evaluate((el) => {
          const s = getComputedStyle(el);
          return `${s.transitionProperty} ${s.transitionDuration}`;
        }),
      ).toBe("opacity 0.12s");
      const frames = await saved.evaluate(async (el) => {
        const tops: number[] = [];
        for (let i = 0; i < 5; i += 1) {
          tops.push(el.getBoundingClientRect().top);
          await new Promise(requestAnimationFrame);
        }
        return tops;
      });
      expect(new Set(frames).size).toBe(1);
      await saved.getByRole("button", { name: "Close", includeHidden: true }).click();
      await expect(saved).toHaveCount(0, { timeout: 500 });
    });
  });
}

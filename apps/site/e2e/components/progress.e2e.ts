import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-25 Progress (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/progress?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("announces the start and the end of an upload, not every percent", async ({ page }) => {
      const upload = page.getByTestId("upload");
      await page.evaluate(() => {
        const root = document.querySelector("[data-testid=upload]") as HTMLElement;
        const heard: string[] = [];
        (window as unknown as { heard: string[] }).heard = heard;
        new MutationObserver(() => {
          const text = root.querySelector("[role=status]")?.textContent ?? "";
          if (text && heard[heard.length - 1] !== text) heard.push(text);
        }).observe(root, { subtree: true, childList: true, characterData: true });
      });
      await upload.getByRole("button", { name: "Upload logo" }).click();
      const bar = upload.getByRole("progressbar", { name: "Uploading" });
      await expect(bar).toHaveAttribute("aria-valuenow", "100", { timeout: 5000 });
      await expect
        .poll(() => page.evaluate(() => (window as unknown as { heard: string[] }).heard))
        .toEqual(["Uploading started", "Uploading complete"]);
      expect(await bar.getAttribute("aria-live")).toBeNull();
    });

    test("is 4, 6 and 8 px tall at sm, md and lg", async ({ page }) => {
      const heights = await page
        .getByTestId("progress-sizes")
        .locator("[data-slot=progress-indicator]")
        .evaluateAll((indicators) =>
          indicators.map((el) => (el.parentElement as HTMLElement).getBoundingClientRect().height),
        );
      expect(heights).toEqual([4, 6, 8]);
    });

    test("sweeps while indeterminate", async ({ page }) => {
      const sweep = page
        .getByTestId("progress-indeterminate")
        .locator("[data-slot=progress-sweep]");
      const style = await sweep.evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.animationName, s.animationDuration];
      });
      expect(style).toEqual(["kolam-progress-sweep", "1.6s"]);
    });
  });

  test.describe(`US-CMP-25 Progress with reduced motion (${primitives})`, () => {
    test("the indeterminate bar moves slowly instead of sweeping", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/preview/progress?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const sweep = page
        .getByTestId("progress-indeterminate")
        .locator("[data-slot=progress-sweep]");
      await expect(sweep).toHaveAttribute("data-motion-essential", "");
      const style = await sweep.evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.animationName, s.animationDuration, s.animationTimingFunction];
      });
      expect(style).toEqual(["kolam-progress-sweep", "4.8s", "linear"]);
      const position = () => sweep.evaluate((el) => el.getBoundingClientRect().left);
      const before = await position();
      await page.waitForTimeout(400);
      expect(await position()).not.toBe(before);
    });
  });
}

import { expect, test } from "@playwright/test";

// A panel that is closing turns round from where it is when it is opened again: its opacity
// carries on from the value it had reached, with no jump back to hidden or to fully shown.

test.describe("US-MOT-02", () => {
  test("a popover reopened while it is closing reverses from where it is, with no jump", async ({
    page,
  }) => {
    await page.goto("/preview/popover?primitives=base-ui");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const trigger = page.getByRole("button", { name: "Share" });
    await trigger.click();
    const panel = page.getByRole("dialog", { name: "Share" });
    await expect(panel).toBeVisible();
    await expect.poll(() => panel.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");

    const run = await trigger.evaluate(async (button) => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const popup = () => document.querySelector<HTMLElement>("[data-slot=popover-content]");
      const opacity = () => Number(getComputedStyle(popup() as HTMLElement).opacity);
      const first = popup();
      (button as HTMLElement).click();
      // Part way through the close.
      const closing: number[] = [];
      while (closing.length < 30) {
        await frame();
        const value = opacity();
        closing.push(value);
        if (value < 0.7) break;
      }
      const before = opacity();
      (button as HTMLElement).click();
      const after: number[] = [];
      for (let i = 0; i < 30; i++) {
        await frame();
        after.push(popup() ? opacity() : -1);
      }
      return { before, after, closing, same: popup() === first };
    });

    // The close really was under way, and the same panel turned round.
    expect(run.before).toBeGreaterThan(0);
    expect(run.before).toBeLessThan(1);
    expect(run.same).toBe(true);
    // From the value it had reached, it only grows again, a little each frame, to fully shown.
    const [first = -1, ...rest] = run.after;
    expect(Math.abs(first - run.before)).toBeLessThan(0.25);
    let previous = first;
    for (const value of rest) {
      expect(value).toBeGreaterThanOrEqual(previous - 0.01);
      previous = value;
    }
    await expect.poll(() => panel.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });
});

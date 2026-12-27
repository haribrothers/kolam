import { expect, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

test.describe("US-BLK-22 Two-column FAQ accordion", () => {
  test("stands in two columns, stacks under 1024 px, and opens one answer over the base duration", async ({
    page,
  }) => {
    const block = await openBlock(page, "faq-01");
    const title = block.getByRole("heading", { name: "Questions, answered" });
    const questions = block.locator("button[aria-expanded]");
    expect((await place(title)).right).toBeLessThanOrEqual((await place(questions.first())).x);

    const second = questions.nth(1);
    const answer = block.getByRole("region").nth(1);
    // Read in the page as it opens: the animation is over before a test could ask for it.
    const ran = second.evaluate(
      (button) =>
        new Promise<number>((resolve, reject) => {
          setTimeout(() => reject(new Error("Nothing moved.")), 3000);
          const look = () => {
            for (const animation of document.getAnimations()) {
              const { target } = animation.effect as KeyframeEffect;
              const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
              if (target && panel && (panel === target || panel.contains(target))) {
                resolve(Number(animation.effect?.getTiming().duration));
                return;
              }
            }
            requestAnimationFrame(look);
          };
          look();
        }),
    );
    await second.click();
    const base = await page.evaluate(() => {
      const value = getComputedStyle(document.documentElement).getPropertyValue("--duration-base");
      return value.trim().endsWith("ms") ? parseFloat(value) : parseFloat(value) * 1000;
    });
    expect(await ran).toBe(base);
    await expect(answer.or(block.getByRole("region"))).toHaveCount(1);

    await page.setViewportSize({ width: 1023, height: 900 });
    expect((await place(title)).bottom).toBeLessThanOrEqual((await place(questions.first())).y);
  });

  test("opens at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const block = await openBlock(page, "faq-01");
    const second = block.locator("button[aria-expanded]").nth(1);
    const moved = await second.evaluate(async (button: HTMLButtonElement) => {
      const seen: number[] = [];
      button.click();
      for (let frame = 0; frame < 6; frame++) {
        await new Promise(requestAnimationFrame);
        const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
        if (panel) seen.push(Math.round(panel.getBoundingClientRect().height));
      }
      return new Set(seen.filter((height) => height > 0)).size;
    });
    expect(moved).toBe(1);
    await expect(second).toHaveAttribute("aria-expanded", "true");
  });
});

import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";
import { speedWhilePlaying } from "./support/speed";

const steps = (view: Locator) => view.getByRole("region", { name: "Steps" });
const step = (view: Locator, name: string) =>
  steps(view).getByRole("button", { name: new RegExp(`^${name}`) });
/** Entrances fade in, and a half-faded text would fail the contrast check. */
const settled = (view: Locator) =>
  expect
    .poll(() =>
      view.evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .every((animation) => animation.effect?.getComputedTiming().endTime === Infinity),
      ),
    )
    .toBe(true);

test.describe("US-AIC-06 Follow a run step by step", () => {
  test("stands the steps in a 420 px column beside the chosen step", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    const list = await place(steps(view));
    expect(list.width).toBe(420);
    const pane = await place(view.getByRole("region", { name: "Edit 3 files" }));
    expect(pane.x).toBeGreaterThanOrEqual(list.right);
    await expect(view.getByRole("button", { name: "All steps" })).toBeHidden();
  });

  test("moves the selection and the details with the arrow keys", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    await step(view, "Edit 3 files").focus();
    await page.keyboard.press("ArrowUp");
    await expect(step(view, "Ran npx kolam add")).toBeFocused();
    await expect(step(view, "Ran npx kolam add")).toHaveAttribute("aria-pressed", "true");
    await expect(view.getByText("Tool: shell")).toBeVisible();
    // One Tab stop: the next Tab leaves the list.
    await page.keyboard.press("Tab");
    await expect(steps(view).locator(":focus")).toHaveCount(0);
  });

  test("on a phone shows the steps first, then a step over them, and a way back", async ({
    page,
  }) => {
    const view = await openBlock(page, "tool-run-view", { width: 390 });
    await expect(steps(view)).toBeVisible();
    await expect(view.getByRole("alertdialog")).toBeHidden();
    await step(view, "Searched the Kolam registry").click();
    await expect(steps(view)).toBeHidden();
    await expect(view.getByRole("region", { name: "Output" })).toBeVisible();
    const back = view.getByRole("button", { name: "All steps" });
    await expect(back).toBeFocused();
    await back.click();
    await expect(steps(view)).toBeVisible();
    await expect(step(view, "Searched the Kolam registry")).toBeFocused();
  });

  for (const mode of ["light", "dark"]) {
    test(`fits every width and direction with no axe violations · ${mode}`, async ({ page }) => {
      test.setTimeout(120_000);
      for (const state of ["", "running", "failed", "denied"]) {
        for (const width of [390, 1440]) {
          for (const dir of ["ltr", "rtl"]) {
            const view = await openBlock(page, "tool-run-view", {
              width,
              query: `?mode=${mode}&dir=${dir}&state=${state}`,
            });
            if (width === 390) await steps(view).locator("[aria-pressed=true]").click();
            await settled(view);
            const name = `${state || "waiting"} · ${width} px · ${dir}`;
            expect((await new AxeBuilder({ page }).analyze()).violations, name).toEqual([]);
            expect(
              await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
              name,
            ).toBe(0);
          }
        }
      }
    });
  }

  test("runs no transition under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    await step(view, "Planned the change").click();
    const moving = await view.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((animation) => animation instanceof CSSTransition)
        .map((animation) => (animation as CSSTransition).transitionProperty)
        .filter((property) => ["scale", "translate", "opacity"].includes(property)),
    );
    expect(moving).toEqual([]);
  });
});

test.describe("US-AIC-06 Run details speed", () => {
  test.describe.configure({ retries: 0 });
  test.use({ viewport: { width: 1440, height: 900 } });

  test("streaming its reasoning, it keeps 50 fps with no long task @perf", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440, query: "?state=streaming" });
    await expect(view.getByText(/^The dashboard needs/)).toBeVisible();
    const speed = await speedWhilePlaying(view, {
      while: "animations",
      until: "all three changes together.",
    });
    const description = `${speed.fps.toFixed(1)} fps, ${Math.round(speed.longest)} ms, over ${Math.round(speed.measured)} ms`;
    test.info().annotations.push({ type: "measured", description });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

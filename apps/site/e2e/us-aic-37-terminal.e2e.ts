import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";
import { speedWhilePlaying } from "./support/speed";

test.describe("US-AIC-37 Show commands, errors, test runs and changed files", () => {
  test("streams a long run, drawing only its last lines and following the end", async ({
    page,
  }) => {
    const terminal = await openBlock(page, "ai-terminal", { query: "?state=long" });
    await expect(terminal.getByText("billing/batch-39.test.ts")).toBeVisible({
      timeout: 30_000,
    });
    const drawn = await terminal.locator("[data-slot=code-block-line]").count();
    // The command, then only the last 400 lines of output.
    expect(drawn).toBe(401);
    await expect(
      terminal.getByRole("button", { name: /^Show 1,6\d\d earlier lines$/ }),
    ).toBeVisible();
    const pre = terminal.locator("pre").first();
    const gap = await pre.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
    expect(gap).toBeLessThan(24);
  });

  test("reads the terminal left to right inside a right-to-left page", async ({ page }) => {
    const terminal = await openBlock(page, "ai-terminal", { query: "?dir=rtl" });
    expect(await terminal.evaluate((el) => getComputedStyle(el).direction)).toBe("ltr");
    await expect(terminal.getByRole("button", { name: "Stop" })).toBeVisible();
  });

  test("opens a changed file from the tree with the keyboard", async ({ page }) => {
    const tree = await openBlock(page, "ai-file-tree");
    await tree.getByRole("treeitem").first().focus();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(page.getByText(/^Opened src\//)).toBeVisible();
  });
});

test.describe("US-AIC-37 Terminal speed", () => {
  test.describe.configure({ retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 } });

  // The run streams 2,000 lines. The first draw isn't counted: the window starts once lines are
  // coming, and ends when the last batch is in, or after 5 s.
  test("streaming 2,000 lines, it keeps 50 fps with no long task @perf", async ({ page }) => {
    const terminal = await openBlock(page, "ai-terminal", { query: "?state=long" });
    await expect
      .poll(() => terminal.locator("[data-slot=code-block-line]").count())
      .toBeGreaterThan(20);
    const speed = await speedWhilePlaying(terminal, {
      while: "[data-slot=code-block-line]",
      until: "billing/batch-39.test.ts",
    });
    const description = `${speed.fps.toFixed(1)} fps, ${Math.round(speed.longest)} ms, over ${Math.round(speed.measured)} ms`;
    test.info().annotations.push({ type: "measured", description });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

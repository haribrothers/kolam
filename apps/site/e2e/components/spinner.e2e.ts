import { expect, type Page, test } from "@playwright/test";

/** Records when the button in the element with this test id is clicked and when a spinner appears. */
const watchForSpinner = (page: Page, testId: string) =>
  page.evaluate((id) => {
    const root = document.querySelector(`[data-testid=${id}]`) as HTMLElement;
    const state: { clickedAt?: number; appearedAt?: number } = {};
    (window as unknown as { spinner: typeof state }).spinner = state;
    root.addEventListener("click", () => {
      state.clickedAt = performance.now();
    });
    new MutationObserver(() => {
      if (state.appearedAt === undefined && root.querySelector("[data-slot=spinner]")) {
        state.appearedAt = performance.now();
      }
    }).observe(root, { subtree: true, childList: true });
  }, testId);
const timing = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { spinner: { clickedAt?: number; appearedAt?: number } }).spinner,
  );

test.describe("US-CMP-25 Spinner", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/spinner");
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  test("never appears when loading ends in under 300 ms", async ({ page }) => {
    const fast = page.getByTestId("fast-load");
    await watchForSpinner(page, "fast-load");
    await fast.getByRole("button").click();
    await expect(fast.getByText("Members loaded")).toBeVisible();
    await page.waitForTimeout(400);
    expect((await timing(page)).appearedAt).toBeUndefined();
  });

  test("appears after 300 ms when loading takes longer", async ({ page }) => {
    const slow = page.getByTestId("slow-load");
    await watchForSpinner(page, "slow-load");
    await slow.getByRole("button").click();
    await expect(slow.getByRole("status")).toHaveText("Loading members…");
    const { clickedAt = 0, appearedAt = 0 } = await timing(page);
    expect(appearedAt - clickedAt).toBeGreaterThanOrEqual(290);
    await expect(slow.getByText("Members loaded")).toBeVisible({ timeout: 3000 });
  });

  test("hides the label visually but keeps it for screen readers", async ({ page }) => {
    const spinner = page.getByTestId("spinner-hidden-label");
    await expect(spinner).toHaveRole("status");
    await expect(spinner).toHaveText("Loading members…");
    const box = await spinner.getByText("Loading members…").boundingBox();
    expect(box?.width).toBeLessThanOrEqual(1);
    expect(box?.height).toBeLessThanOrEqual(1);
  });

  test("is 14, 18 and 24 px at sm, md and lg", async ({ page }) => {
    const sizes = await page
      .getByTestId("spinner-sizes")
      .locator("svg")
      .evaluateAll((icons) => icons.map((icon) => Number.parseFloat(getComputedStyle(icon).width)));
    expect(sizes).toEqual([14, 18, 24]);
  });

  test("turns three times slower with reduced motion, and keeps turning", async ({ page }) => {
    const duration = () =>
      page
        .getByTestId("spinner-sizes")
        .locator("svg")
        .first()
        .evaluate((icon) => getComputedStyle(icon).animationDuration);
    const normal = Number.parseFloat(await duration());
    await page.emulateMedia({ reducedMotion: "reduce" });
    const reduced = Number.parseFloat(await duration());
    expect(reduced).toBeCloseTo(normal * 3, 5);
    expect(
      await page
        .getByTestId("spinner-sizes")
        .locator("svg")
        .first()
        .evaluate((icon) => [getComputedStyle(icon).animationName, icon.dataset.motionEssential]),
    ).toEqual(["kolam-spin", ""]);
  });
});

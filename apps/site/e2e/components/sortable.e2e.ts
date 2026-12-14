import { expect, type Page, test } from "@playwright/test";

const tasks = (page: Page) => page.getByRole("list", { name: "Tasks" });
const item = (page: Page, name: string) => tasks(page).getByRole("button", { name, exact: true });
const status = (page: Page) =>
  page.locator("[data-slot=sortable]").first().locator("[data-slot=sortable-status]");
const order = (page: Page) => page.getByTestId("task-order");
/** Waits a few frames, so the list has measured its items after a pick-up. */
const settle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0;
        const next = () => (++frames >= 4 ? resolve() : requestAnimationFrame(next));
        requestAnimationFrame(next);
      }),
  );

test.describe("US-CMP-30 Sortable", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/sortable");
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  test('picks up "Build" with Space and announces it', async ({ page }) => {
    await item(page, "Build").focus();
    await page.keyboard.press("Space");
    await expect(status(page)).toHaveText("Picked up Build. Use arrows, Space to drop.");
    await expect(status(page)).toHaveAttribute("aria-live", "assertive");
  });

  // Each key waits for the announcement of the one before, as a person listening would.
  test("moves it up with Up and drops it with Space", async ({ page }) => {
    await item(page, "Build").focus();
    await page.keyboard.press("Space");
    await expect(status(page)).toHaveText("Picked up Build. Use arrows, Space to drop.");
    await settle(page);
    await page.keyboard.press("ArrowUp");
    await expect(status(page)).toHaveText("Build is over position 1 of 3.");
    await page.keyboard.press("Space");
    await expect(status(page)).toHaveText("Build moved to position 1 of 3.");
    await expect(order(page)).toHaveText("Order: Build, Design, Launch");
    await expect(item(page, "Build")).toBeFocused();
  });

  test("returns it to where it was on Escape", async ({ page }) => {
    await item(page, "Build").focus();
    await page.keyboard.press("Space");
    await expect(status(page)).toHaveText("Picked up Build. Use arrows, Space to drop.");
    await settle(page);
    await page.keyboard.press("ArrowDown");
    await expect(status(page)).toHaveText("Build is over position 3 of 3.");
    await page.keyboard.press("Escape");
    await expect(order(page)).toHaveText("Order: Design, Build, Launch");
    await expect(status(page)).toHaveText("Cancelled. Build is back in position 2 of 3.");
  });

  test("shows a drop placeholder while a pointer drags, and reorders on drop", async ({ page }) => {
    const design = await item(page, "Design").boundingBox();
    const build = await item(page, "Build").boundingBox();
    if (!design || !build) throw new Error("no items");
    await page.mouse.move(design.x + 20, design.y + design.height / 2);
    await page.mouse.down();
    await page.mouse.move(design.x + 20, build.y + build.height / 2 + 8, { steps: 12 });

    const placeholder = tasks(page).locator("[data-placeholder]");
    await expect(placeholder).toHaveCount(1);
    expect(
      await placeholder
        .locator("div")
        .first()
        .evaluate((el) => getComputedStyle(el).borderStyle),
    ).toBe("dashed");
    // The placeholder has moved down to the place the item will land.
    await expect
      .poll(async () => Math.round((await placeholder.boundingBox())?.y ?? 0))
      .toBe(Math.round(build.y));
    // The lifted copy follows the pointer with the overlay shadow.
    const lifted = page.locator('[class*="cursor-grabbing"][class*="--overlay-shadow"]');
    await expect(lifted).toBeVisible();

    await page.mouse.up();
    await expect(order(page)).toHaveText("Order: Build, Design, Launch");
    await expect(status(page)).toHaveText("Design moved to position 2 of 3.");
  });

  test("drags a grid item by its grip button", async ({ page }) => {
    const grip = page.getByRole("button", { name: "Move Vermilion" });
    const palette = page
      .locator("[data-slot=sortable]")
      .nth(1)
      .locator("[data-slot=sortable-status]");
    await grip.focus();
    await page.keyboard.press("Space");
    await expect(palette).toHaveText("Picked up Vermilion. Use arrows, Space to drop.");
    await settle(page);
    await page.keyboard.press("ArrowRight");
    await expect(palette).toHaveText("Vermilion is over position 2 of 6.");
    await page.keyboard.press("Space");
    await expect(palette).toHaveText("Vermilion moved to position 2 of 6.");
    await expect(grip).toBeFocused();
  });
});

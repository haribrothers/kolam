import { expect, type Page, test } from "@playwright/test";

const sidebarWidth = (page: Page) =>
  page
    .getByTestId("docs-split")
    .locator("[data-slot=resizable-panel]")
    .first()
    .evaluate((el) => el.getBoundingClientRect().width);
const handle = (page: Page) => page.getByRole("separator", { name: "Resize sidebar" });

test.describe("US-CMP-29 Resizable", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/resizable");
    await page.evaluate(() => window.localStorage.removeItem("kolam-resizable-docs-split"));
    await page.reload();
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  test("the handle is a 1 px line with a 9 × 22 grip and a 12 px hit area", async ({ page }) => {
    const line = await handle(page).boundingBox();
    expect(line?.width).toBe(1);
    const grip = await handle(page).locator("span").boundingBox();
    expect([grip?.width, grip?.height]).toEqual([9, 22]);
    const hit = await handle(page).evaluate((el) => getComputedStyle(el, "::after").width);
    expect(hit).toBe("12px");
  });

  test("resizes the panel by 10 px with Left and Right, within its min and max", async ({
    page,
  }) => {
    const start = await sidebarWidth(page);
    await handle(page).focus();
    await page.keyboard.press("ArrowRight");
    expect(await sidebarWidth(page)).toBeCloseTo(start + 10, 0);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    expect(await sidebarWidth(page)).toBeCloseTo(start - 10, 0);
    // The max is 50 % and the min 20 % of the group.
    const group = await page
      .getByTestId("docs-split")
      .locator("[data-slot=resizable]")
      .evaluate((el) => el.getBoundingClientRect().width);
    for (let i = 0; i < 40; i++) await page.keyboard.press("ArrowRight");
    expect(await sidebarWidth(page)).toBeCloseTo((group - 1) * 0.5, 0);
    await expect(handle(page)).toHaveAttribute("aria-valuenow", "50");
    for (let i = 0; i < 40; i++) await page.keyboard.press("ArrowLeft");
    expect(await sidebarWidth(page)).toBeCloseTo((group - 1) * 0.2, 0);
    await expect(handle(page)).toHaveAttribute("aria-valuenow", "20");
  });

  test("collapses the sidebar with Enter, and restores it with Enter again", async ({ page }) => {
    await handle(page).focus();
    await page.keyboard.press("ArrowRight");
    const before = await sidebarWidth(page);
    await page.keyboard.press("Enter");
    expect(await sidebarWidth(page)).toBe(0);
    await page.keyboard.press("Enter");
    expect(await sidebarWidth(page)).toBeCloseTo(before, 0);
  });

  test("restores the sizes after a reload with autoSaveId", async ({ page }) => {
    await handle(page).focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
    const resized = await sidebarWidth(page);
    await page.reload();
    await expect(page.locator("main[data-ready]")).toBeVisible();
    expect(await sidebarWidth(page)).toBeCloseTo(resized, 0);
    expect(
      await page.evaluate(() => window.localStorage.getItem("kolam-resizable-docs-split")),
    ).toMatch(/^\[/);
  });

  test("follows a pointer drag and turns the handle accent", async ({ page }) => {
    const start = await sidebarWidth(page);
    const box = await handle(page).boundingBox();
    if (!box) throw new Error("no handle");
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(x + 40, box.y + box.height / 2, { steps: 4 });
    await expect(handle(page)).toHaveAttribute("data-dragging", "");
    const accent = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "var(--accent)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    // The colour eases in, so it is read once the transition has finished.
    await expect
      .poll(() => handle(page).evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe(accent);
    await page.mouse.up();
    expect(await sidebarWidth(page)).toBeCloseTo(start + 40, 0);
  });

  test("resizes stacked panels with Up and Down", async ({ page }) => {
    const terminal = page.getByRole("separator", { name: "Resize terminal" });
    const editor = page.getByText("Editor").locator("..");
    const height = () => editor.evaluate((el) => el.getBoundingClientRect().height);
    const start = await height();
    await terminal.focus();
    await page.keyboard.press("ArrowDown");
    expect(await height()).toBeCloseTo(start + 10, 0);
  });

  test.describe("right to left", () => {
    test("Left grows the panel that starts on the right", async ({ page }) => {
      await page.locator("main").evaluate((main) => main.setAttribute("dir", "rtl"));
      const start = await sidebarWidth(page);
      await handle(page).focus();
      await page.keyboard.press("ArrowLeft");
      expect(await sidebarWidth(page)).toBeCloseTo(start + 10, 0);
    });
  });
});

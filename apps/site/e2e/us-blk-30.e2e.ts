import { expect, type Locator, type Page, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

const panel = (page: Page | Locator) => page.locator("[data-slot=sidebar]");
const width = (found: Locator) => found.evaluate((el) => el.getBoundingClientRect().width);

test.describe("US-BLK-30 Collapsible app sidebar", () => {
  test("narrows from 240 to 56 px by its button and Ctrl + B, and back", async ({ page }) => {
    const block = await openBlock(page, "sidebar-02");
    const sidebar = panel(block);
    expect(await width(sidebar)).toBe(240);
    expect(
      await sidebar
        .locator("nav")
        .evaluate((el) => getComputedStyle(el).transitionDuration.split(",")[0]),
    ).toBe("0.2s");
    await block.getByRole("button", { name: "Collapse" }).click();
    await expect.poll(() => width(sidebar)).toBe(56);
    await expect(block.getByRole("button", { name: "Expand" })).toBeVisible();
    await page.keyboard.press("Control+b");
    await expect.poll(() => width(sidebar)).toBe(240);
    await expect(block.getByRole("button", { name: "Collapse" })).toBeVisible();
  });

  test("narrows at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const block = await openBlock(page, "sidebar-02");
    await block.getByRole("button", { name: "Collapse" }).click();
    expect(await width(panel(block))).toBe(56);
  });

  test("names each item in a tooltip on hover and focus once collapsed, and not before", async ({
    page,
  }) => {
    const block = await openBlock(page, "sidebar-02");
    const tooltip = page.locator("[data-slot=tooltip][data-open]");
    const reports = block.getByRole("link", { name: "Reports" });
    await reports.hover();
    await page.waitForTimeout(500);
    await expect(tooltip).toHaveCount(0);
    await block.getByRole("button", { name: "Collapse" }).click();
    await expect.poll(() => width(panel(block))).toBe(56);
    await reports.hover();
    await expect(tooltip).toHaveText("Reports");
    await page.mouse.move(900, 500);
    await expect(tooltip).toHaveCount(0);
    await block.getByRole("link", { name: "Lumen" }).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(reports).toBeFocused();
    await expect(tooltip).toHaveText("Reports");
    await block.getByRole("link", { name: "Settings" }).focus();
    await page.keyboard.press("Tab");
    await expect(tooltip).toHaveText("Expand");
  });

  test("comes back collapsed from the server after a reload, with no flash", async ({ page }) => {
    const block = await openBlock(page, "sidebar-02");
    await block.getByRole("button", { name: "Collapse" }).click();
    expect((await page.context().cookies()).map(({ name, value }) => [name, value])).toContainEqual(
      ["kolam-sidebar-state", "collapsed"],
    );
    // The HTML itself is collapsed, before any script runs.
    const html = await (await page.request.get("/preview/sidebar-02")).text();
    expect(html).toContain('data-slot="sidebar" data-state="collapsed"');
    // Every width the sidebar has from the first paint on.
    await page.addInitScript(() => {
      const seen: number[] = [];
      Object.assign(window, { seen });
      const look = () => {
        const found = document.querySelector("[data-slot=sidebar]");
        if (found) seen.push(found.getBoundingClientRect().width);
        requestAnimationFrame(look);
      };
      look();
    });
    await page.reload();
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await page.waitForTimeout(300);
    const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
    expect(seen.length).toBeGreaterThan(0);
    expect([...new Set(seen)]).toEqual([56]);
  });

  test("is a sheet that Open navigation opens under 640 px", async ({ page }) => {
    const block = await openBlock(page, "sidebar-02", { width: 639 });
    await expect(panel(block)).toBeHidden();
    const open = block.getByRole("button", { name: "Open navigation" });
    await open.click();
    const sheet = page.getByRole("dialog", { name: "Navigation" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("link", { name: "Reports" }).click();
    await expect(sheet).toBeHidden();
    await expect(block.getByRole("heading", { level: 1 })).toHaveText("Reports");
    await page.setViewportSize({ width: 640, height: 900 });
    await expect(panel(block)).toBeVisible();
    await expect(open).toBeHidden();
  });

  test("collapses for the session in the gallery's sandbox, with nothing in the console", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(String(error)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/blocks/dashboard-shells");
    const frame = page.locator('[data-block="sidebar-02"]');
    await frame.scrollIntoViewIfNeeded();
    const block = frame.frameLocator("iframe");
    await expect(block.locator("main[data-ready]")).toBeVisible();
    await block.getByRole("button", { name: "Collapse" }).click();
    await expect(block.locator("[data-slot=sidebar]")).toHaveAttribute("data-state", "collapsed");
    await expect(block.getByRole("button", { name: "Expand" })).toBeVisible();
    expect(problems).toEqual([]);
  });
});

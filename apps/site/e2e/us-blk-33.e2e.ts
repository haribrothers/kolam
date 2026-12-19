import { expect, type Locator, test } from "@playwright/test";
import { gridOf, openBlock, place } from "./support/block-preview";

const lines = (block: Locator) => block.locator("[data-slot=chart] path.recharts-area-curve");
const cssOf = (found: Locator, name: string) =>
  found.evaluate((el, property) => getComputedStyle(el).getPropertyValue(property), name);

test.describe("US-BLK-33 Revenue, plan mix, customers and activity", () => {
  test("draws this period as an area and the one before as a dashed line, which Compare hides", async ({
    page,
  }) => {
    const block = await openBlock(page, "dashboard-01");
    await expect(lines(block)).toHaveCount(2);
    const first = block.locator("[data-slot=chart]");
    const tokens = await first.evaluate((el) => {
      const probe = document.createElement("i");
      el.append(probe);
      const read = (token: string) => {
        probe.style.color = `var(${token})`;
        return getComputedStyle(probe).color;
      };
      const found = { chart: read("--chart-1"), other: read("--chart-other") };
      probe.remove();
      return found;
    });
    expect(await cssOf(lines(block).nth(0), "stroke")).toBe(tokens.chart);
    expect(await cssOf(lines(block).nth(1), "stroke")).toBe(tokens.other);
    await expect(lines(block).nth(1)).toHaveAttribute("stroke-dasharray", "4 4");
    // Only this period has a fill under its line.
    await expect(
      block.locator('[data-slot=chart] path.recharts-area-area[fill^="url("]'),
    ).toHaveCount(1);
    const labels = block.locator("[data-slot=chart] .recharts-xAxis-tick-labels text");
    await expect(labels.first()).toHaveText("Oct 31");
    await expect(labels.last()).toHaveText("Nov 29");
    await block.getByRole("switch", { name: "Compare" }).click();
    await expect(lines(block)).toHaveCount(1);
    await expect(block.getByText("Previous", { exact: true })).toHaveCount(0);
  });

  test("names a point's date and both values on hover and from the keyboard", async ({ page }) => {
    const block = await openBlock(page, "dashboard-01");
    const chart = block.locator("[data-slot=chart]");
    await expect(lines(block)).toHaveCount(2);
    const tooltip = chart.locator("[data-slot=chart-tooltip]");
    const { x, y, right, height } = await place(chart);
    await page.mouse.move((x + right) / 2, y + height / 2);
    await page.mouse.move(right - 2, y + height / 2);
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText("Nov 29");
    await expect(tooltip).toContainText("$3,581");
    await expect(tooltip).toContainText("$3,375");
    await page.mouse.move(2, 2);
    await expect(tooltip).toBeHidden();
    await chart.focus();
    await page.keyboard.press("ArrowRight");
    await expect(tooltip).toContainText("Oct 31");
    await expect(tooltip).toContainText("$2,457");
    await expect(tooltip).toContainText("$2,316");
    // The tooltip is on top of the lines, inside the chart.
    const box = await place(tooltip);
    const frame = await place(chart);
    expect(box.x).toBeGreaterThanOrEqual(frame.x);
    expect(box.right).toBeLessThanOrEqual(frame.right);
    expect(
      await page.evaluate(
        ([left, top]) =>
          document.elementsFromPoint(left as number, top as number)[0]?.closest("svg") !== null,
        [box.x + box.width / 2, box.y + box.height / 2],
      ),
    ).toBe(true);
  });

  test("stacks its cards under 1024 px, and scrolls the table in its card with the names in place", async ({
    page,
  }) => {
    const block = await openBlock(page, "dashboard-01", { width: 1024 });
    const pair = block.locator("[data-slot=card]");
    expect(await gridOf(pair)).toEqual({ columns: 2, rows: 2 });
    await page.setViewportSize({ width: 1023, height: 900 });
    expect(await gridOf(pair)).toEqual({ columns: 1, rows: 4 });
    await page.setViewportSize({ width: 390, height: 900 });
    const table = block.getByRole("table", { name: "Top customers" });
    const scroller = table.locator("xpath=..");
    expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    const name = table.getByRole("cell", { name: "Northwind Labs" });
    const before = (await place(name)).x;
    await scroller.evaluate((el) => {
      el.scrollLeft = 80;
    });
    expect(Math.abs((await place(name)).x - before)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

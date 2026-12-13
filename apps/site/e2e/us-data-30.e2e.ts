import { expect, type Page, test } from "@playwright/test";

async function card(page: Page, name: string) {
  await page.goto(`/data/charts#${name}`);
  await page.waitForLoadState("networkidle");
  const found = page.locator(`#${name}`);
  await found.scrollIntoViewIfNeeded();
  return found;
}

test.describe("US-DATA-30 Radar and radial charts", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("a radar chart draws a shape per series and reads each axis with the arrow keys", async ({
    page,
  }) => {
    const radar = await card(page, "chart-radar-multiple");
    const chart = radar.locator("[data-slot=radar-chart] [role=img]");
    await expect(chart.locator(".recharts-radar")).toHaveCount(2);
    await expect(radar.getByRole("listitem")).toHaveText(["Pro", "Business"]);
    await chart.focus();
    await page.keyboard.press("Home");
    const live = radar.locator("[data-slot=radar-chart] [aria-live=polite]");
    await expect(live).toHaveText(/^Dashboards, Pro \d+%, Business \d+%$/);
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(/^Reports, /);
    // The marked axis shows its values beside the chart too.
    await expect(radar.locator("[data-slot=chart-tooltip]")).toContainText("Reports");
  });

  test("a radar chart's grid can be a polygon, a circle, dots or nothing", async ({ page }) => {
    const radar = await card(page, "chart-radar-grid");
    const grid = radar.locator(".recharts-polar-grid");
    await expect(radar.getByRole("radio", { name: "Circle" })).toBeChecked();
    await expect(grid.locator(".recharts-polar-grid-concentric-circle").first()).toBeAttached();
    await radar.getByRole("radio", { name: "Polygon" }).click();
    await expect(grid.locator(".recharts-polar-grid-concentric-circle")).toHaveCount(0);
    await expect(grid.locator(".recharts-polar-grid-concentric-polygon").first()).toBeAttached();
    await radar.getByRole("radio", { name: "None" }).click();
    await expect(radar.locator(".recharts-polar-grid-concentric")).toHaveCount(0);
  });

  test("a radial progress ring shows its share in the middle and reads it from the keyboard", async ({
    page,
  }) => {
    const radial = await card(page, "chart-radial-progress");
    const chart = radial.getByRole("img", { name: /Seats used/ });
    await expect(radial.locator("[data-slot=radial-chart]")).toContainText("72%");
    await chart.focus();
    await page.keyboard.press("ArrowRight");
    await expect(radial.locator("[aria-live=polite]")).toHaveText("Seats used, 72%, 180 of 250");
  });

  test("a half ring splits sign-ups by plan, with the total and the shares in its legend", async ({
    page,
  }) => {
    const radial = await card(page, "chart-radial-stacked");
    const chart = radial.locator("[data-slot=radial-chart]");
    await expect(chart).toContainText("1,920");
    await expect(chart).toContainText("Free 62%");
    await expect(chart).toContainText("Pro 28%");
    await expect(chart).toContainText("Team 10%");
  });

  test("several rings list each goal in a legend, and the ⋯ menu shows them as a table", async ({
    page,
  }) => {
    const radial = await card(page, "chart-radial-multiple");
    await expect(radial.getByRole("list", { name: /goals/ }).getByRole("listitem")).toHaveCount(3);
    await radial.getByRole("button", { name: /more|options|menu/i }).click();
    await page.getByRole("menuitem", { name: "Show as table" }).click();
    const table = radial.getByRole("table");
    await expect(table.getByRole("row")).toHaveCount(4);
    await expect(table.getByRole("columnheader")).toHaveText(["Goal", "Progress", "Value", "Max"]);
  });
});

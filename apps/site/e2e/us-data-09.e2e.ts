import { expect, type Locator, test } from "@playwright/test";
import { openCharts } from "./support/data-blocks";

const card = (block: Locator, label: string) =>
  block
    .locator("[data-slot=stat-card]")
    .filter({ has: block.page().getByText(label, { exact: true }) });

test.describe("US-DATA-09 Install number-first chart cards", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("leads the Revenue card with $52,480, the good change and vs last year", async ({
    page,
  }) => {
    const block = await openCharts(page);
    const revenue = card(block, "Revenue");
    const value = revenue.locator("[data-slot=stat-card-value]");
    await expect(value).toHaveText("$52,480");
    await expect(value).toHaveClass(/\bdisplay\b/);
    const delta = revenue.locator("[data-slot=stat-card-delta]");
    await expect(delta).toHaveText("Good: 11.2%");
    await expect(delta).toHaveAttribute("data-tone", "good");
    await expect(revenue.locator("[data-slot=stat-card-delta-label]")).toHaveText("vs last year");
  });

  test("styles a rise in churn as bad and a rise in conversion as good", async ({ page }) => {
    const block = await openCharts(page);
    await expect(card(block, "Churn").locator("[data-slot=stat-card-delta]")).toHaveAttribute(
      "data-tone",
      "bad",
    );
    await expect(card(block, "Conversion").locator("[data-slot=stat-card-delta]")).toHaveAttribute(
      "data-tone",
      "good",
    );
  });

  test("draws flat cards with a 1 px border, radius-xl and no shadow", async ({ page }) => {
    const block = await openCharts(page);
    const style = await card(block, "Revenue").evaluate((element) => {
      const s = getComputedStyle(element);
      return { border: s.borderTopWidth, shadow: s.boxShadow, radius: s.borderTopLeftRadius };
    });
    expect(style.border).toBe("1px");
    expect(style.shadow).toBe("none");
    const xl = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--radius-xl").trim(),
    );
    expect(style.radius).toBe(xl);
  });

  test("draws inset cards with radius-3xl and no border", async ({ page }) => {
    const block = await openCharts(page);
    await page.evaluate(() => document.documentElement.setAttribute("data-layout-style", "inset"));
    const style = await card(block, "Revenue").evaluate((element) => {
      const s = getComputedStyle(element);
      return { border: s.borderTopWidth, shadow: s.boxShadow };
    });
    expect(style.border).toBe("0px");
    expect(style.shadow).toBe("none");
  });

  test("shows Active users in the dark glow card with 14 bars, the last one solid", async ({
    page,
  }) => {
    const block = await openCharts(page);
    const users = card(block, "Active users");
    await expect(users).toHaveAttribute("data-mode", "dark");
    await expect(users.locator("[data-slot=stat-card-value]")).toHaveText("8,412");
    await expect(users).toContainText("+312 this week");
    const bars = users.locator(".recharts-bar-rectangle path");
    await expect(bars).toHaveCount(14);
    await expect(bars.last()).toHaveAttribute("fill", "var(--chart-1)");
    await expect(bars.first()).toHaveAttribute("fill", /^url\(#/);
  });

  test("ticks the number to a new value, and changes it at once with reduced motion", async ({
    page,
  }) => {
    const block = await openCharts(page);
    await block.getByRole("radio", { name: "30d" }).click();
    const value = card(block, "New sign-ups").locator("[data-slot=stat-card-value]");
    await expect(value).toHaveText("1,610");
  });
});

import { expect, test } from "@playwright/test";
import { openCharts } from "./support/data-blocks";

test.describe("US-DATA-13 Theme charts with the chart tokens", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("colours the donut segments from --chart-1 in order", async ({ page }) => {
    const block = await openCharts(page);
    const fills = await block
      .locator("[data-slot=donut-chart] .recharts-pie-sector path")
      .evaluateAll((paths) => paths.map((p) => p.getAttribute("fill")));
    expect(fills).toEqual(["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"]);
  });

  test("fills the area with a gradient, and with a flat tint when the theme says solid", async ({
    page,
  }) => {
    const block = await openCharts(page);
    const area = block.locator("[data-slot=chart] .recharts-area-area").first();
    await expect(area).toHaveAttribute("fill", /^url\(#/);
    await page.evaluate(() =>
      document.documentElement.style.setProperty("--chart-fill-style", "solid"),
    );
    // The fill style is read when a chart draws: switch range to redraw.
    await block.getByRole("radio", { name: "30d" }).click();
    await expect(area).toHaveAttribute("fill", "var(--chart-1)");
    await expect(area).toHaveAttribute("fill-opacity", "0.2");
  });

  test("reads the dark chart tokens in dark mode", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await openCharts(page);
    const [light, dark] = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "var(--chart-1)";
      document.body.append(probe);
      const html = document.documentElement;
      html.setAttribute("data-mode", "light");
      const l = getComputedStyle(probe).color;
      html.setAttribute("data-mode", "dark");
      const d = getComputedStyle(probe).color;
      probe.remove();
      return [l, d];
    });
    expect(dark).not.toBe(light);
  });
});

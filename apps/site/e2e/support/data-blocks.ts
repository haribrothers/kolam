import { expect, type Locator, type Page } from "@playwright/test";

export const tableUrl = "/preview/data-table-01";
export const chartsUrl = "/preview/charts-01";

/** The customers table on its preview page, hydrated. */
export async function openTable(page: Page, query = ""): Promise<Locator> {
  await page.goto(`${tableUrl}${query}`);
  const block = page.locator("[data-slot=data-table-01]");
  await expect(block).toBeVisible();
  await page.waitForLoadState("networkidle");
  return block;
}

/** The charts dashboard on its preview page, hydrated. */
export async function openCharts(page: Page): Promise<Locator> {
  await page.goto(chartsUrl);
  const block = page.locator("[data-slot=charts-01]");
  await expect(block).toBeVisible();
  await page.waitForLoadState("networkidle");
  return block;
}

/** The body rows of the desktop table. */
export const bodyRows = (block: Locator) => block.locator("tbody tr:not([aria-hidden])");

/** The customer names in the desktop table, in order. */
export const names = (block: Locator) =>
  bodyRows(block).locator("td:nth-child(2) span.truncate.font-medium").allTextContents();

/** The tick labels of a chart, in order: Recharts draws both axes' ticks in one layer. */
export const ticks = (chart: Locator) =>
  chart.locator(".recharts-cartesian-axis-tick-value").allTextContents();

/** The x-axis labels of a chart: the ticks that aren't amounts. */
export const xTicks = async (chart: Locator) =>
  (await ticks(chart)).filter((label) => !/\d/.test(label));

export const mrrHeader = (block: Locator) => block.getByRole("columnheader", { name: /MRR/ });

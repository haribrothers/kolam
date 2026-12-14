import { expect, test } from "@playwright/test";
import { bodyRows, mrrHeader, names, openTable } from "./support/data-blocks";

test.describe("US-DATA-01 Install the data table with sorting and pages", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("first shows 8 customers sorted by MRR, highest first, on page 1 of 6", async ({ page }) => {
    const block = await openTable(page);
    await expect(block.getByRole("heading", { name: "Customers" })).toBeVisible();
    await expect(block).toContainText("Sample data · block data-table-01");
    await expect(block.getByRole("button", { name: "Reset" })).toHaveCount(0);
    await expect(bodyRows(block)).toHaveCount(8);
    expect(await names(block)).toEqual([
      "Meera Iyer",
      "Priya Nair",
      "Ananya Rao",
      "Nisha Pillai",
      "Rohan Desai",
      "Arjun Shah",
      "Lakshmi Menon",
      "Sanjay Verma",
    ]);
    await expect(block.getByText("Page 1 of 6")).toBeVisible();
    await expect(mrrHeader(block)).toHaveAttribute("aria-sort", "descending");
  });

  test("flips to lowest first when the MRR header is clicked or pressed", async ({ page }) => {
    const block = await openTable(page);
    const header = mrrHeader(block);
    await header.getByRole("button").click();
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    // Customers with no MRR sort as 0 and show a dash.
    await expect(bodyRows(block).first().locator("td").nth(4)).toHaveText("—");
    await header.getByRole("button").focus();
    await page.keyboard.press("Enter");
    await expect(header).toHaveAttribute("aria-sort", "descending");
    await page.keyboard.press("Space");
    await expect(header).toHaveAttribute("aria-sort", "ascending");
  });

  test("shows 20 rows on page 1 of 3 when 20 rows per page is picked", async ({ page }) => {
    const block = await openTable(page);
    const pages = block.getByRole("navigation", { name: "Customer pages" });
    await pages.getByRole("button", { name: "Next page" }).click();
    await expect(block.getByText("Page 2 of 6")).toBeVisible();
    await pages.getByRole("combobox", { name: "Rows per page" }).click();
    await page.getByRole("option", { name: "20" }).click();
    await expect(bodyRows(block)).toHaveCount(20);
    await expect(block.getByText("Page 1 of 3")).toBeVisible();
  });

  test("disables Previous on the first page and Next on the last", async ({ page }) => {
    const block = await openTable(page);
    const pages = block.getByRole("navigation", { name: "Customer pages" });
    await expect(pages.getByRole("button", { name: "Previous page" })).toBeDisabled();
    for (let i = 0; i < 5; i++) await pages.getByRole("button", { name: "Next page" }).click();
    await expect(block.getByText("Page 6 of 6")).toBeVisible();
    await expect(pages.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  test("keeps the header row and the Customer column pinned when the table scrolls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 720, height: 700 });
    const block = await openTable(page);
    const container = block.locator("[data-slot=table-container]");
    const customer = block.getByRole("columnheader", { name: "Customer" });
    const before = await customer.boundingBox();
    await container.evaluate((element) => {
      element.scrollLeft = 400;
    });
    await expect.poll(() => container.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    const after = await customer.boundingBox();
    expect(Math.round(after?.x ?? 0)).toBe(Math.round(before?.x ?? 0));
    const position = await block
      .locator("thead th")
      .first()
      .evaluate((element) => getComputedStyle(element).position);
    expect(position).toBe("sticky");
  });

  // A frame-rate check: it needs a real machine, so pull requests skip it and the nightly run has it.
  test("scrolls 10,000 rows at 50 frames a second or more, with no more than 40 rows in the DOM", {
    tag: "@perf",
  }, async ({ page }) => {
    const block = await openTable(page, "?state=virtualize");
    const container = block.locator("[data-slot=table-container]");
    await expect(bodyRows(block).first()).toBeVisible();
    const result = await container.evaluate(async (element) => {
      let frames = 0;
      let most = 0;
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          frames++;
          element.scrollTop += 120;
          most = Math.max(most, element.querySelectorAll("tbody tr:not([aria-hidden])").length);
          if (now - start < 5000) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });
      return { fps: frames / ((performance.now() - start) / 1000), most };
    });
    expect(result.fps).toBeGreaterThanOrEqual(50);
    expect(result.most).toBeLessThanOrEqual(40);
    expect(result.most).toBeGreaterThan(0);
  });
});

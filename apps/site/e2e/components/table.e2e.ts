import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-22 Table (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/table?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("is named by its caption", async ({ page }) => {
      await expect(page.getByRole("table", { name: "Invoices", exact: true })).toBeVisible();
      await expect(page.getByRole("table", { name: "Revenue by month" })).toBeAttached();
    });

    test("right-aligns amounts with tabular figures", async ({ page }) => {
      const amount = page
        .getByRole("table", { name: "Invoices", exact: true })
        .getByRole("cell", { name: "$1,240.00" });
      const style = await amount.evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.textAlign, s.fontVariantNumeric];
      });
      expect(["end", "right"]).toContain(style[0]);
      expect(style[1]).toContain("tabular-nums");
    });

    test("has 40 px rows by default and 32 px rows when compact", async ({ page }) => {
      const rowHeight = (name: string) =>
        page
          .getByRole("table", { name, exact: true })
          .getByRole("row")
          .nth(1)
          .evaluate((el) => el.getBoundingClientRect().height);
      expect(await rowHeight("Invoices")).toBe(40);
      expect(await rowHeight("Invoices, compact")).toBe(32);
    });

    test("keeps the first column fixed while the table scrolls sideways", async ({ page }) => {
      const table = page.getByRole("table", { name: "Revenue by month" });
      const box = page.locator("[data-slot=table-container]", { has: table });
      const first = table.getByRole("rowheader", { name: "Saffron Cafe" });
      const jan = table.getByRole("cell").first();
      const before = await first.boundingBox();
      const janBefore = await jan.boundingBox();
      await box.evaluate((el) => {
        el.scrollLeft = 200;
      });
      await expect.poll(() => box.evaluate((el) => el.scrollLeft)).toBe(200);
      const after = await first.boundingBox();
      const janAfter = await jan.boundingBox();
      expect(after?.x).toBe(before?.x);
      expect(Math.round((janBefore?.x ?? 0) - (janAfter?.x ?? 0))).toBe(200);
    });

    test("keeps the header in view while the box scrolls down", async ({ page }) => {
      const table = page.getByRole("table", { name: "Revenue by month" });
      const box = page.locator("[data-slot=table-container]", { has: table });
      const header = table.getByRole("columnheader", { name: "Feb" });
      const top = (await box.boundingBox())?.y ?? 0;
      await box.evaluate((el) => {
        el.scrollTop = 120;
      });
      await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBe(120);
      expect(Math.round((await header.boundingBox())?.y ?? -1)).toBe(Math.round(top + 1));
    });

    test("can be scrolled from the keyboard when its content overflows", async ({ page }) => {
      const table = page.getByRole("table", { name: "Revenue by month" });
      const box = page.locator("[data-slot=table-container]", { has: table });
      await expect(box).toHaveAttribute("tabindex", "0");
      const plain = page.locator("[data-slot=table-container]", {
        has: page.getByRole("table", { name: "Invoices, compact" }),
      });
      await expect(plain).not.toHaveAttribute("tabindex");
    });

    test("shows skeleton rows and aria-busy while loading", async ({ page }) => {
      const table = page.getByRole("table", { name: "Loading invoices" });
      await expect(table).toHaveAttribute("aria-busy", "true");
      await expect(table.locator("[data-slot=table-skeleton-row]")).toHaveCount(4);
      await expect(table.locator("[data-slot=table-skeleton-row] td")).toHaveCount(16);
    });

    test("selects rows with their checkboxes and sorts by invoice", async ({ page }) => {
      const table = page.getByRole("table", { name: "Invoices", exact: true });
      const all = table.getByRole("checkbox", { name: "Select all invoices" });
      await expect(all).toHaveAttribute("aria-checked", "mixed");
      await table.getByRole("checkbox", { name: "Select INV-1042" }).click();
      const row = table.getByRole("row", { name: /INV-1042/ });
      await expect(row).toHaveAttribute("data-selected", "true");
      await all.click();
      await expect(table.locator("tbody tr[data-selected]")).toHaveCount(3);

      const invoice = table.getByRole("columnheader", { name: "Invoice", exact: true });
      await expect(invoice).toHaveAttribute("aria-sort", "descending");
      await expect(table.getByRole("row").nth(1)).toContainText("INV-1042");
      await invoice.getByRole("button").click();
      await expect(invoice).toHaveAttribute("aria-sort", "ascending");
      await expect(table.getByRole("row").nth(1)).toContainText("INV-1040");
    });
  });
}

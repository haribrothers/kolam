import { expect, test } from "@playwright/test";
import { openTable } from "./support/data-blocks";

test.describe("US-DATA-04 Choose columns and open row actions", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("lists the hideable columns in View, and keeps a hidden one in localStorage", async ({
    page,
  }) => {
    const block = await openTable(page);
    await block.getByRole("button", { name: "View" }).click();
    const menu = page.getByRole("menu");
    const items = menu.getByRole("menuitemcheckbox");
    await expect(items).toHaveText(["Status", "Plan", "MRR", "Seats", "Last active"]);
    for (const item of await items.all())
      await expect(item).toHaveAttribute("aria-checked", "true");
    await menu.getByRole("menuitemcheckbox", { name: "Seats" }).click();
    await expect(block.getByRole("columnheader", { name: "Seats" })).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("kolam-data-table-01-columns"))).toBe(
      JSON.stringify(["seats"]),
    );
    await page.reload();
    await expect(page.locator("[data-slot=data-table-01]")).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Seats" })).toHaveCount(0);
  });

  test("names each row's actions button and offers Copy email, Edit and Delete", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const block = await openTable(page);
    const actions = block.getByRole("button", { name: "Actions for Meera Iyer" });
    await actions.click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem")).toHaveText(["Copy email", "Edit", "Delete"]);
    await expect(menu.getByRole("separator")).toHaveCount(1);
    await menu.getByRole("menuitem", { name: "Copy email" }).click();
    await expect(page.getByText("Email copied.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("meera@example.com");
  });
});

import { expect, type Page, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

const tags = (page: Page, field: string) =>
  page
    .locator("[data-slot=tags-input]")
    .filter({ has: page.getByLabel(field, { exact: true }) })
    .locator("[data-slot=tag]");

test.describe("US-CMP-09 TagsInput", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/tags-input");
  });

  test('adds three tags when "a, b, c" is pasted', async ({ page }) => {
    const input = page.getByRole("combobox", { name: "Topics" });
    await input.focus();
    await input.evaluate((el) => {
      const data = new DataTransfer();
      data.setData("text/plain", "a, b, c");
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
    });
    await expect(tags(page, "Topics")).toHaveText(["react", "tailwind", "a", "b", "c"]);
  });

  test('says "react" is already added for a duplicate', async ({ page }) => {
    const input = page.getByRole("combobox", { name: "Topics" });
    await input.pressSequentially("react");
    await page.keyboard.press("Enter");
    await expect(page.getByText('"react" is already added')).toBeVisible();
    await expect(tags(page, "Topics")).toHaveText(["react", "tailwind"]);
  });

  test('shows "3 of 3 tags" at the limit', async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Labels" });
    await expect(page.getByText("2 of 3 tags")).toBeVisible();
    await input.pressSequentially("cli,");
    await expect(page.getByText("3 of 3 tags")).toBeVisible();
    await input.pressSequentially("more");
    await page.keyboard.press("Enter");
    await expect(tags(page, "Labels")).toHaveText(["ui", "docs", "cli"]);
  });

  test("moves between tags with the arrow keys, with a visible focus ring", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Labels" });
    await input.focus();
    await page.keyboard.press("ArrowLeft");
    const remove = page.getByRole("button", { name: "Remove docs" });
    await expect(remove).toBeFocused();
    const tag = tags(page, "Labels").filter({ hasText: "docs" });
    expect(await tag.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
    await page.keyboard.press("Backspace");
    await expect(tags(page, "Labels")).toHaveText(["ui"]);
    await expect(page.getByRole("button", { name: "Remove ui" })).toBeFocused();
  });

  test("is 38 px tall at md and 32 px at sm", async ({ page }) => {
    const height = (name: string) =>
      page
        .locator("[data-slot=tags-input-group]")
        .filter({ has: page.getByRole("textbox", { name, exact: true }) })
        .evaluate((el) => el.getBoundingClientRect().height);
    expect(await height("Small")).toBe(32);
    expect(await height("Labels")).toBe(38);
  });
});

floatingLabelTests({
  item: "tags-input",
  surface: "[data-slot=tags-input-group]",
  rest: async (field, page) => {
    const remove = field.locator("[data-slot=tag-remove]");
    while ((await remove.count()) > 0) await remove.first().click();
    await leave(page);
  },
});

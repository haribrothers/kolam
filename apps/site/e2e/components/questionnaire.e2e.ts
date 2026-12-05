import { expect, test } from "@playwright/test";

test.describe("Questionnaire", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/questionnaire");
  });

  test("answers every question from the keyboard and keeps answers going back", async ({
    page,
  }) => {
    const root = page.getByRole("group", { name: "Getting started" });
    await expect(root.getByText("Question 1 of 3")).toBeVisible();
    await root.getByRole("button", { name: "Skip" }).focus();
    await page.keyboard.press("Tab");
    await expect(root.getByRole("radio", { name: "A dashboard" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(root.getByRole("radio", { name: "A marketing site" })).toBeFocused();
    await page.keyboard.press("Space");
    await page.keyboard.press("Enter");
    await expect(root.getByText("Question 2 of 3")).toBeVisible();
    await expect(root.getByRole("checkbox", { name: "Charts" })).toBeFocused();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await root.getByRole("button", { name: "Back" }).click();
    await expect(root.getByRole("radio", { name: "A marketing site" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await page.keyboard.press("Enter");
    await expect(root.getByRole("checkbox", { name: "Data table" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await page.keyboard.press("Enter");
    await expect(root.getByText("Question 3 of 3 · optional")).toBeVisible();
    await root.getByRole("button", { name: "Finish" }).click();
    await expect(page.getByText("Thanks, you are all set.")).toBeVisible();
    await expect(page.locator("pre")).toContainText('"notes": null');
    await expect(page.locator("pre")).toContainText('"building": "marketing"');
  });

  test("keeps its panel between 360 and 560 px wide", async ({ page }) => {
    const width = await page
      .getByRole("group", { name: "Getting started" })
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(width).toBeGreaterThanOrEqual(360);
    expect(width).toBeLessThanOrEqual(560);
  });
});

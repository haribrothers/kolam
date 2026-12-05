import { expect, test } from "@playwright/test";

test.describe("US-CMP-21 Badge", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/badge");
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  test("is 18 px tall at sm and 20 px at md", async ({ page }) => {
    expect((await page.getByTestId("badge-sm").boundingBox())?.height).toBe(18);
    expect((await page.getByTestId("badge-md").boundingBox())?.height).toBe(20);
  });

  test("shows the status word with its colour", async ({ page }) => {
    const statuses = page.getByTestId("invoice-statuses");
    for (const [word, token] of [
      ["Paid", "--success-text"],
      ["Due soon", "--warning-text"],
      ["Overdue", "--danger-text"],
    ] as const) {
      const badge = statuses.getByText(word, { exact: true });
      await expect(badge).toBeVisible();
      const [colour, expected] = await badge.evaluate((el, name) => {
        const probe = document.createElement("span");
        probe.style.color = `var(${name})`;
        document.body.append(probe);
        const tokenColour = getComputedStyle(probe).color;
        probe.remove();
        return [getComputedStyle(el).color, tokenColour];
      }, token);
      expect(colour).toBe(expected);
    }
  });

  test("removes a tag from its Remove button", async ({ page }) => {
    const remove = page.getByRole("button", { name: "Remove react" });
    await remove.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Remove react" })).toHaveCount(0);
    await page.getByRole("button", { name: "Remove design" }).click();
    await expect(page.getByRole("button", { name: "Remove design" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Remove tokens" })).toBeVisible();
  });
});

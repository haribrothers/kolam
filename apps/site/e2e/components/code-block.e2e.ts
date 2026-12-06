import { expect, test } from "@playwright/test";

test.describe("US-CMP-51 CodeBlock", () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  });

  test("colours the code from the code tokens once Shiki has loaded", async ({ page }) => {
    await page.goto("/preview/code-block");
    const block = page.locator("[data-slot=code-block]").first();
    await expect(block.locator("pre")).toContainText("export function Save()");
    const keyword = block.locator("pre span[style]", { hasText: /^import$/ }).first();
    await expect(keyword).toBeVisible({ timeout: 15_000 });
    const [colour, token] = await keyword.evaluate((element) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--code-keyword)";
      element.closest("[data-slot=code-block]")?.append(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(element).color, expected];
    });
    expect(colour).toBe(token);
    await expect(block.locator("[data-line='4']")).toHaveAttribute("data-highlighted", "");
  });

  test("copies the code and confirms it", async ({ page }) => {
    await page.goto("/preview/code-block");
    const block = page.locator("[data-slot=code-block]").first();
    await block.getByRole("button", { name: "Copy code" }).click();
    await expect(block.getByRole("button", { name: "Copied" })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('import { Button } from "@/components/ui/button";');
  });

  test("moves between package-manager tabs with the arrow keys and copies the shown one", async ({
    page,
  }) => {
    await page.goto("/preview/code-block?example=tabs");
    await page.getByRole("tab", { name: "pnpm" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "npm", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.getByRole("button", { name: "Copy code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui add code-block",
    );
  });

  test("shows the collapsed block and expands it", async ({ page }) => {
    await page.goto("/preview/code-block?view=states");
    const more = page.getByRole("button", { name: /^Show \d+ more lines$/ });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await more.click();
    await expect(page.getByRole("button", { name: "Show fewer lines" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});

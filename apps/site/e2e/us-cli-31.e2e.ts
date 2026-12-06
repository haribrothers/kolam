import { expect, test } from "@playwright/test";

test.describe("US-CLI-31 Point non-MCP tools to Markdown docs", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("previews llms.txt, llms-full.txt and button.md and links each file", async ({ page }) => {
    await page.goto("/docs/ai-mcp");
    const tabs = page.getByRole("tablist", { name: "Files for AI tools" }).getByRole("tab");
    await expect(tabs).toHaveText(["llms.txt", "llms-full.txt", "button.md"]);
    for (const [label, href] of [
      ["llms.txt", "/llms.txt"],
      ["llms-full.txt", "/llms-full.txt"],
      ["button.md", "/docs/components/button.md"],
    ] as const) {
      await page.getByRole("tab", { name: label }).click();
      await expect(page.locator(`[data-preview="${label}"] pre`)).toBeVisible();
      await expect(
        page.getByRole("link", { name: new RegExp(`${href.replace(/\./g, "\\.")}$`) }),
      ).toHaveAttribute("href", href);
    }
  });

  test("starts the llms.txt preview with the title, the summary and the Docs list", async ({
    page,
  }) => {
    await page.goto("/docs/ai-mcp");
    const preview = page.locator('[data-preview="llms.txt"] pre');
    const text = (await preview.textContent()) ?? "";
    expect(text.split("\n").slice(0, 5)).toEqual([
      "# Kolam",
      "",
      "> React components, blocks and themes on Base UI or Radix and Tailwind CSS 4.",
      "",
      "## Docs",
    ]);
  });

  test("explains Copy prompt and Copy as Markdown, and hides Open in v0", async ({ page }) => {
    await page.goto("/docs/ai-mcp");
    await expect(page.getByText("On every block and component page")).toBeVisible();
    const terms = page.locator("dl");
    await expect(terms.locator("dt")).toHaveText(["Copy prompt", "Copy as Markdown"]);
    await expect(terms.locator("dd")).toHaveText([
      "A ready-made instruction with the install command and the files it adds.",
      "The whole page as Markdown, for any chat tool.",
    ]);
    await expect(page.getByText(/Open in v0/)).toHaveCount(0);
  });

  test("copies the pricing-02 prompt with its install command and files", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/ai-mcp");
    await page.getByRole("button", { name: "Copy prompt" }).click();
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    const prompt = await page.evaluate(() => navigator.clipboard.readText());
    expect(prompt).toContain("npx kolamui add pricing-02");
    expect(prompt).toContain("components/blocks/pricing-02.tsx");
    expect(prompt).toContain("components/ui/segmented-control.tsx");
  });
});

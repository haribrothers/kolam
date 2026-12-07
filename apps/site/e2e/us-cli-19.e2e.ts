import { expect, type Page, test } from "@playwright/test";

const tree = (page: Page) => page.locator("[data-starter-tree]");
const files = async (page: Page) =>
  tree(page)
    .locator("[data-file]")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-file")));
const card = (page: Page, title: string) =>
  page.locator('[data-slot="card"]').filter({ hasText: title });

test.describe("US-CLI-19 Read the Start a registry docs page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/start-a-registry");
  });

  test("the tree follows the answer picked in the terminal", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "1 · Run the starter" })).toBeVisible();
    const kinds = page.getByRole("radiogroup", { name: "What are you building?" });
    await expect(kinds.getByRole("radio")).toHaveCount(3);
    expect(await files(page)).toContain("registry/ui/data-card.tsx");
    expect(await files(page)).not.toContain("registry/blocks/dashboard-01/dashboard-01.tsx");

    await kinds.getByRole("radio", { name: /A full kit on Kolam/ }).click();
    await expect(tree(page)).toHaveAttribute("data-starter-tree", "kit");
    expect(await files(page)).toContain("registry/blocks/dashboard-01/dashboard-01.tsx");

    // Arrow keys move between the answers.
    await page.keyboard.press("ArrowDown");
    await expect(kinds.getByRole("radio", { name: /Themes only/ })).toBeChecked();
    expect(await files(page)).not.toContain("registry/ui/data-card.tsx");
    expect(await files(page)).toContain("docs/acme-theme.mdx");
  });

  test("each file has its note", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "What it creates" })).toBeVisible();
    await expect(page.getByText("Kolam stays a dependency", { exact: true })).toBeVisible();
    for (const [file, note] of [
      ["kolam-registry.json", "lists your items"],
      ["kolam.json", "your Kolam setup"],
      ["registry/ui/data-card.tsx", "starter component"],
      ["registry/hooks/use-count-up.ts", "used by data-card"],
      ["previews/data-card.preview.tsx", "states shown in kolam dev"],
      ["docs/data-card.mdx", "docs page, props filled in"],
    ]) {
      await expect(tree(page).locator(`[data-file="${file}"]`)).toContainText(note as string);
    }
  });

  test("explains the four local commands", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "2 · Work on it locally" })).toBeVisible();
    for (const [command, title] of [
      ["kolam dev", "Preview every state"],
      ["kolam docs", "Docs pages for free"],
      ["kolam check", "Checks before you ship"],
      ["kolam build", "Build and publish"],
    ]) {
      await expect(card(page, title as string)).toContainText(command as string);
    }
    await expect(card(page, "Build and publish")).toContainText(
      "Writes public/r JSON from kolam-registry.json, ready to host anywhere.",
    );
    await expect(card(page, "Build and publish")).not.toContainText("Kolam Cloud");
    await expect(
      page.getByText("✖ data-card.tsx:14 uses #1F7A4D. Use the success token."),
    ).toBeVisible();
  });

  test("shows the starter component with a copy button", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "3 · The starter component" })).toBeVisible();
    const block = page.locator("[data-starter-component]");
    await expect(block).toContainText("registry/ui/data-card.tsx");
    await expect(block).toContainText("export function DataCard");
    await expect(block.getByRole("button", { name: /copy/i })).toBeVisible();
  });

  test("links to the next pages", async ({ page }) => {
    const build = page.getByRole("link", { name: /Build on Kolam →/ });
    await expect(build).toHaveAttribute("href", "/docs/build-on-kolam");
    const publish = page.getByRole("link", { name: /Publish a registry →/ });
    await expect(publish).toHaveAttribute("href", "/docs/publish-a-registry");
    await expect(card(page, "Publish a registry →")).toContainText(
      "Host it yourself, public or private.",
    );
    await expect(page.getByText("List it on the Marketplace")).toHaveCount(0);
  });

  test("the tree moves under the terminal on a phone, and nothing overflows", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const terminal = await page.getByRole("radiogroup").boundingBox();
    const box = await tree(page).boundingBox();
    expect(box?.y ?? 0).toBeGreaterThan((terminal?.y ?? 0) + (terminal?.height ?? 0));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});

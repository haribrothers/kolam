import { expect, type Page, test } from "@playwright/test";
import { cliReference } from "./support/cli-reference";

const reference = cliReference();
const tabs = (page: Page) => page.getByRole("tablist", { name: "Agent tool" });
// The panel of the chosen tab; the one fading out is inert.
const panel = (page: Page) =>
  page.locator('[role="tabpanel"]:not([inert])').filter({ hasText: "Quickest" });

test.describe("US-CLI-30 Explain MCP setup per client on the docs page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/ai-mcp");
  });

  test("each tab shows that tool's quickest setup and its config file", async ({ page }) => {
    await expect(tabs(page).getByRole("tab")).toHaveText(
      reference.aiTools.map((tool) => tool.label),
    );
    expect(reference.aiTools.map((tool) => tool.id)).toEqual([
      reference.aiTools[0]?.id,
      "cursor",
      "vscode",
      "windsurf",
      "zed",
      "other",
    ]);
    for (const tool of reference.aiTools) {
      await tabs(page).getByRole("tab", { name: tool.label, exact: true }).click();
      const quickest = panel(page).locator(`[data-quickest="${tool.id}"]`);
      const config = panel(page).locator(`[data-config="${tool.id}"]`);
      if (tool.quickest.kind === "command") {
        await expect(quickest).toContainText(tool.quickest.command as string);
      } else {
        for (const step of tool.quickest.steps ?? []) await expect(quickest).toContainText(step);
      }
      await expect(quickest).toContainText(tool.quickest.note);
      const where = tool.setup.path ?? (tool.setup.where as string);
      await expect(config).toContainText(`Or add it yourself to ${where}`);
      // Every setup runs the same server.
      const text = ((await panel(page).textContent()) ?? "").replace(/\s+/g, " ");
      expect(text).toMatch(/npx -y kolamui mcp|"-y", "kolamui", "mcp"|"npx"/);
      await expect(config).toContainText("kolamui");
    }
    for (const id of ["windsurf", "zed"]) {
      const tool = reference.aiTools.find((candidate) => candidate.id === id);
      expect(tool?.quickest.note).toBe("Kolam can't write this file for you; paste the snippet.");
    }
  });

  test("Other shows the generic command and the hosted endpoint", async ({ page }) => {
    const other = reference.aiTools.find((tool) => tool.id === "other");
    await tabs(page).getByRole("tab", { name: other?.label, exact: true }).click();
    await expect(panel(page)).toContainText("npx -y kolamui mcp");
    await expect(panel(page)).toContainText("https://kolamui.com/mcp");
    await expect(panel(page)).toContainText("Read-only without a token.");
    await expect(panel(page).getByRole("link", { name: "More about it" })).toHaveAttribute(
      "href",
      "#hosted-endpoint",
    );
  });

  test("read-only mode changes the snippets and dims the tools that write", async ({ page }) => {
    const config = panel(page).locator("[data-config]");
    await expect(config).not.toContainText("--read-only");
    await page.getByRole("switch", { name: "Read-only mode" }).click();
    await expect(config).toContainText('"--read-only"');
    await expect(panel(page).locator("[data-quickest]")).toContainText("mcp --read-only");

    for (const tool of reference.mcpTools) {
      const card = page.locator(`[data-tool="${tool.name}"]`);
      if (tool.readOnly) {
        await expect(card).not.toHaveAttribute("data-off", "");
      } else {
        await expect(card).toHaveAttribute("data-off", "");
        await expect(card.locator("s")).toHaveText("Writes files");
      }
    }
    expect(reference.mcpTools.filter((tool) => !tool.readOnly).map((tool) => tool.name)).toEqual([
      "kolam_add",
      "kolam_apply_theme",
    ]);
  });

  test("lists the seven tools as Read or Writes files", async ({ page }) => {
    const cards = page.getByRole("list", { name: "MCP tools" }).getByRole("listitem");
    await expect(cards).toHaveCount(7);
    for (const tool of reference.mcpTools) {
      const card = page.locator(`[data-tool="${tool.name}"]`);
      await expect(card).toContainText(tool.readOnly ? "Read" : "Writes files");
      await expect(card).toContainText(tool.description);
    }
    await expect(page.locator('[data-tool="kolam_get_theme"]')).toContainText(
      "Reads your theme and its current token values.",
    );
    await expect(page.locator('[data-tool="kolam_apply_theme"]')).toContainText(
      "Applies a built-in theme to your CSS file.",
    );
    await expect(
      page.getByText(
        "Clients ask before running tools that write files, if you have approvals on.",
      ),
    ).toBeVisible();
  });

  test("a tool step shows its summary and timing, and opens to input and output", async ({
    page,
  }) => {
    const search = page.locator('[data-tool-step="kolam_search"]');
    await expect(search).toContainText("kolam_search");
    await expect(search).toContainText("310 ms");
    await expect(search).toHaveAttribute("aria-expanded", "false");

    const add = page.locator('[data-tool-step="kolam_add"]');
    await add.click();
    await expect(add).toHaveAttribute("aria-expanded", "true");
    const example = page.getByRole("region", { name: "Example" });
    await expect(example.getByText("Input", { exact: true })).toBeVisible();
    await expect(example.getByText("Output", { exact: true })).toBeVisible();
    await expect(example).toContainText('{ "items": ["pricing-02"] }');
    await expect(example).toContainText("+ components/blocks/pricing-02.tsx");
    // Nothing public names a paid plan.
    await expect(page.locator("main")).not.toContainText("Pro members");
  });

  test("remembers the chosen tab", async ({ page }) => {
    const second = reference.aiTools[1]?.label as string;
    await tabs(page).getByRole("tab", { name: second, exact: true }).click();
    await page.reload();
    await expect(tabs(page).getByRole("tab", { name: second, exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("fits a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});

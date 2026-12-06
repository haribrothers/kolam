import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const map = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../../packages/cli/migrate/shadcn-map.json", import.meta.url)),
    "utf8",
  ),
) as { variables: Record<string, string>; components: Record<string, { kolam?: string | null }> };

test.describe("US-CLI-51 Read the Migrate from shadcn/ui docs page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/migrate-from-shadcn");
  });

  test("opens with what the command does and the dry-run command", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Migrate from shadcn/ui");
    await expect(
      page.getByText(
        "Move a shadcn/ui project to Kolam in one command. It reads only your files, asks per component, and can be undone.",
      ),
    ).toBeVisible();
    const command = page
      .locator('[data-slot="docs-code-block"]')
      .filter({ hasText: "npx kolamui@latest migrate from-shadcn --dry-run" })
      .first();
    await expect(command).toBeVisible();
    await expect(command.getByRole("button", { name: /copy/i })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText([
      "1 · Check the plan",
      "2 · Choose per component",
      "3 · Config and tokens",
      "4 · Check and roll back",
    ]);
  });

  test("shows a sample plan and the requirements", async ({ page }) => {
    const main = page.locator("main");
    await expect(main).toContainText("TypeScript, React 19, Tailwind 4, a clean git tree");
    for (const line of [
      "Matched · 6 components",
      "No Kolam match · 1",
      "CSS variables · 18 to map, 1 kept",
      "Files to edit · 15",
      "Dry run. Nothing was written.",
    ]) {
      await expect(main).toContainText(line);
    }
    await expect(main).toContainText("Blocks aren't converted yet.");
  });

  test("explains the three choices and that edited files default to Keep", async ({ page }) => {
    for (const title of [
      "Replace with Kolam (backup kept)",
      "Keep mine (unmanaged)",
      "Review diff",
    ]) {
      await expect(
        page.locator('[data-slot="card"]').filter({ hasText: title }).first(),
      ).toBeVisible();
    }
    await expect(page.locator("main")).toContainText("edited files default to Keep");
  });

  test("the mapping tables are the map the migration uses", async ({ page }) => {
    const variables = page
      .getByRole("table")
      .filter({ has: page.getByRole("columnheader", { name: "shadcn/ui variable" }) });
    const rows = Object.entries(map.variables);
    await expect(variables.locator("tbody tr")).toHaveCount(rows.length);
    const shownVariables = await variables.locator("tbody tr").allInnerTexts();
    expect(shownVariables.map((row) => row.split(/\s+/).filter(Boolean))).toEqual(rows);
    expect(map.variables["--card"]).toBe("--surface");
    expect(map.variables["--destructive"]).toBe("--danger");

    const components = page
      .getByRole("table")
      .filter({ has: page.getByRole("columnheader", { name: "shadcn/ui component" }) });
    const matched = Object.entries(map.components)
      .filter(([, entry]) => typeof entry.kolam === "string")
      .map(([from, entry]) => [from, entry.kolam]);
    const shown = await components.locator("tbody tr").allInnerTexts();
    expect(shown.map((row) => row.split(/\s+/).filter(Boolean))).toEqual(matched);
    expect(matched).toContainEqual(["sheet", "sheet"]);
    expect(matched).toContainEqual(["sonner", "toast"]);
  });

  test("shows how to check and roll back, and what the report lists", async ({ page }) => {
    await expect(
      page.locator('[data-slot="card"]').filter({ hasText: "kolam doctor" }).first(),
    ).toBeVisible();
    await expect(
      page.locator('[data-slot="card"]').filter({ hasText: "kolam restore <timestamp>" }).first(),
    ).toBeVisible();
    const report = page.getByRole("table").filter({ hasText: "What it lists" });
    await expect(report.locator("tbody tr td:first-child")).toHaveText([
      "Replaced",
      "Kept",
      "No Kolam match",
      "Not from shadcn/ui — left as is",
      "CSS variables",
      "Warnings",
      "npm packages you can remove",
      "Blocks",
      "Next steps",
    ]);
  });

  test("the homepage and the sidebar open it, and no other docs page names another kit", async ({
    page,
    request,
  }) => {
    await expect(
      page
        .getByRole("navigation", { name: /docs/i })
        .first()
        .getByRole("link", { name: "Migrate from shadcn/ui" }),
    ).toHaveAttribute("href", "/docs/migrate-from-shadcn");

    await page.goto("/");
    const link = page.getByRole("link", {
      name: /Coming from shadcn\/ui\? Migrate in one command/,
    });
    await expect(link).toHaveAttribute("href", "/docs/migrate-from-shadcn");

    for (const slug of [
      "cli/init",
      "merging-updates",
      "start-a-registry",
      "build-on-kolam",
      "publish-a-registry",
      "ai-mcp",
    ]) {
      const markdown = await (await request.get(`/docs/${slug}.md`)).text();
      expect(markdown, slug).not.toMatch(/shadcn/i);
    }
  });
});

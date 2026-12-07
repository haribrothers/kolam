import { expect, test } from "@playwright/test";
import { cliReference } from "./support/cli-reference";

const reference = cliReference();

test.describe("US-CLI-34 Install the Kolam agent skill with kolam init", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("the Agent skill section shows the install command and what the skill teaches", async ({
    page,
  }) => {
    await page.goto("/docs/ai-mcp");
    const heading = page.getByRole("heading", { level: 2, name: "Agent skill" });
    await expect(heading).toBeVisible();
    // It sits below the client tabs.
    const tabs = await page.getByRole("tablist", { name: "Agent tool" }).boundingBox();
    expect((await heading.boundingBox())?.y ?? 0).toBeGreaterThan(tabs?.y ?? 0);

    expect(reference.skill.command).toBe("npx kolamui add skill");
    await expect(page.getByText(`$ ${reference.skill.command}`)).toBeVisible();
    await expect(page.getByText(reference.skill.note)).toBeVisible();
    for (const line of [
      "The kolam CLI commands and when to use them",
      "Theme tokens instead of raw colours and sizes",
      "Base UI or Radix, and how they differ",
      "Reading and respecting kolam.json",
      "The MCP tools and what each one does",
    ]) {
      await expect(page.getByRole("listitem").filter({ hasText: line })).toBeVisible();
    }
  });

  test("the page's Markdown carries the same section", async ({ request }) => {
    const markdown = await (await request.get("/docs/ai-mcp.md")).text();
    expect(markdown).toContain("## Agent skill");
    expect(markdown).toContain(`$ ${reference.skill.command}`);
    expect(markdown).toContain("- Theme tokens instead of raw colours and sizes");
  });
});

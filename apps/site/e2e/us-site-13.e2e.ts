import { expect, test } from "@playwright/test";

test.describe("US-SITE-13 Get every docs page as Markdown and llms.txt", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("copies the page as Markdown and confirms it", async ({ page, context, request }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/installation");
    const button = page.getByRole("button", { name: "Copy page as Markdown" });
    await button.click();
    await expect(page.locator("header").getByRole("button", { name: "Copied" })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(await (await request.get("/docs/installation.md")).text());
    // Code blocks and the components' content are kept as Markdown.
    expect(copied).toContain("```bash\nnpx create-next-app@latest my-app\n```");
    expect(copied).toContain("$ npx kolamui@latest init --yes");
    expect(copied).toContain("## 4. Use it");
    expect(copied).not.toContain("<Framework");
  });

  test("serves /docs/installation.md as text/markdown", async ({ request }) => {
    const response = await request.get("/docs/installation.md");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/markdown");
    const text = await response.text();
    expect(
      text.startsWith("# Installation\n\n> Set up Kolam in a new or existing React project."),
    ).toBe(true);
    expect((await request.get("/docs.md")).status()).toBe(200);
    expect((await request.get("/docs/components/button.md")).status()).toBe(200);
    expect((await request.get("/docs/no-such-page.md")).status()).toBe(404);
  });

  test("starts llms.txt with the title, the summary and the Docs list", async ({ request }) => {
    const text = await (await request.get("/llms.txt")).text();
    expect(text.split("\n").slice(0, 5)).toEqual([
      "# Kolam",
      "",
      "> React components, blocks and themes on Base UI or Radix and Tailwind CSS 4.",
      "",
      "## Docs",
    ]);
  });

  test("links each component's Markdown with a one-line summary and its examples under it", async ({
    request,
  }) => {
    const text = await (await request.get("/llms.txt")).text();
    // The section runs to the next heading, such as "## Motion presets".
    const section = text.split("## Components\n\n")[1]?.split("\n\n## ")[0] ?? "";
    const lines = section.trim().split("\n");
    const links = lines.filter((line) => line.startsWith("- "));
    expect(links.length).toBeGreaterThan(10);
    for (const [i, line] of lines.entries()) {
      if (!line.startsWith("- ")) {
        // An examples line belongs to the component line above it.
        expect(line).toMatch(/^ {2}Examples: \S/);
        expect(lines[i - 1]).toMatch(/\/docs\/components\//);
        continue;
      }
      expect(line).toMatch(
        /^- \[[^\]]+\]\(https:\/\/[^)]+\/(docs\/components|effects|backgrounds|interactions)\/[a-z0-9-]+\.md\): \S/,
      );
      // Every component page is followed by its examples; an effect has a playground instead.
      if (line.includes("/docs/components/")) expect(lines[i + 1]).toMatch(/^ {2}Examples: /);
      else expect(lines[i + 1] ?? "").not.toMatch(/^ {2}Examples: /);
    }
    // The examples come in the order the preview's example select offers them.
    expect(text).toMatch(
      /- \[Dialog\]\([^)]+\/docs\/components\/dialog\.md\): [^\n]+\n {2}Examples: Default, With a form, Destructive confirmation, Scrollable content, Nested dialog, Drawer on phones, All variants\n/,
    );
    expect(text).toMatch(/- \[Button\]\(https:\/\/[^)]+\/docs\/components\/button\.md\): /);
    // An effect links the Markdown of its own page.
    expect(text).toMatch(/- \[Marquee\]\(https:\/\/[^)]+\/effects\/marquee\.md\): /);
    expect(text).not.toContain("/docs/components/marquee.md");
    // Each motion preset links the Markdown of its own page.
    expect(text).toMatch(/## Motion presets\n\n- \[fade\]\(https:\/\/[^)]+\/motion\/fade\.md\): /);
  });

  test("serves an effect's Markdown at its own page's .md address only", async ({ request }) => {
    const response = await request.get("/effects/marquee.md");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/markdown");
    expect(await response.text()).toContain("npx kolamui add marquee");
    expect((await request.get("/docs/components/marquee.md")).status()).toBe(404);
    expect((await request.get("/effects/no-such-effect.md")).status()).toBe(404);
  });

  test("puts every docs page's Markdown in llms-full.txt in sidebar order", async ({ request }) => {
    const full = await (await request.get("/llms-full.txt")).text();
    const order = ["# Introduction", "# Installation", "# Theming and tokens", "# AI & MCP"].map(
      (title) => full.indexOf(`\n${title}\n`),
    );
    expect(order.every((index) => index > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(full).toContain("\n# Button\n");
  });

  test("opens the page's MDX file on GitHub in a new tab", async ({ page }) => {
    await page.goto("/docs/installation");
    const link = page.getByRole("link", { name: /Edit on GitHub/ });
    await expect(link).toHaveAttribute(
      "href",
      "https://github.com/haribrothers/kolam/blob/main/apps/site/content/docs/installation.mdx",
    );
    await expect(link).toHaveAttribute("target", "_blank");
  });
});

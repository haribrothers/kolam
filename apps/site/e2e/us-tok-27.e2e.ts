import { expect, test } from "./support/test";

// The typography docs: the font roles, the type scale, changing fonts, self-hosting and Indian
// scripts, after Looks in the sidebar, and as Markdown.

test.describe("US-TOK-27 read the typography docs", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("sits after Looks in the sidebar and explains the roles and the scale", async ({ page }) => {
    await page.goto("/docs/typography");
    await expect(page.getByRole("heading", { level: 1, name: "Typography" })).toBeVisible();
    const names = await page
      .getByRole("navigation", { name: "Docs" })
      .getByRole("group")
      .first()
      .getByRole("link")
      .allTextContents();
    const links = names.map((name) => name.replace(/\s*Preview$/, ""));
    expect(links.indexOf("Typography")).toBe(links.indexOf("Looks") + 1);
    const article = page.locator("article");
    await expect(article.getByRole("heading", { level: 2 })).toHaveText([
      "Three font roles",
      "The type scale",
      "Change the fonts",
      "Self-hosted fonts",
      "Indian scripts",
    ]);
    for (const variable of ["--font-heading", "--font-sans", "--font-mono"]) {
      await expect(article).toContainText(variable);
    }
    const scale = article.locator("[data-token]");
    await expect(scale).toHaveCount(14);
    await expect(scale.first()).toContainText(".display-xl");
    await expect(scale.first()).toContainText("60 / 1.04");
    await expect(scale.first()).toContainText("Heading");
    await expect(scale.last()).toContainText("Code");
  });

  test("shows the commands, the manual way, self-hosting and the Indian script rules", async ({
    page,
  }) => {
    await page.goto("/docs/typography");
    const article = page.locator("article");
    await expect(article).toContainText("npx kolamui theme set font=fraunces/inter/jetbrains-mono");
    await expect(article).toContainText("npx kolamui init --font fraunces/inter/jetbrains-mono");
    await expect(article).toContainText("Set fonts to Fraunces / Inter / JetBrains Mono.");
    await expect(article.getByRole("heading", { name: "By hand" })).toBeVisible();
    await expect(article).toContainText("font-src 'self'");
    await expect(article).toContainText("Browse all Google Fonts");
    await expect(article).toContainText("@fontsource-variable/noto-sans-devanagari");
    await expect(article).toContainText("@fontsource-variable/noto-sans-tamil");
    await expect(article).toContainText("npx kolamui theme set indic=off");
    await expect(article.getByRole("link", { name: "Open the Type page →" })).toHaveAttribute(
      "href",
      "/type",
    );
  });

  test("serves /docs/typography.md with the scale table and the commands", async ({ request }) => {
    const response = await request.get("/docs/typography.md");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/markdown");
    const text = await response.text();
    expect(text.startsWith("# Typography\n")).toBe(true);
    expect(text).toContain(
      "| `.display-xl` | 60 / 1.04 | 600 | -3.5% | Heading | Landing heroes |",
    );
    expect(text).toContain("npx kolamui theme set font=fraunces/inter/jetbrains-mono");
    expect(text).toMatch(/\[Open the Type page\]\(\S*\/type\)/);
    expect(text).not.toContain("<TypeScaleTable");
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain("/docs/typography.md");
  });
});

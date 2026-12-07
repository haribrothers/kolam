import { expect, type Page, test } from "@playwright/test";

const example = (page: Page) => page.getByRole("list", { name: "Example kolam.json" });
const card = (page: Page) => page.locator('[aria-label$=" option"]');
const options = (page: Page) => page.getByRole("table", { name: "All options" });

test.describe("US-CLI-14 Explore kolam.json on its docs page", () => {
  test.use({
    viewport: { width: 1440, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/kolam-json");
  });

  test("shows the 26-line example with style selected", async ({ page }) => {
    const lines = example(page).getByRole("listitem");
    await expect(lines).toHaveCount(26);
    const text = (await lines.allInnerTexts()).join("\n");
    expect(text).toContain('"kolam":');
    expect(text).toMatch(/"ai": \{ "tools": \["[a-z-]+"\] \}/);
    expect(text).not.toContain('"tsx"');
    await expect(example(page).getByRole("button", { pressed: true })).toContainText('"style"');

    await expect(card(page)).toContainText('"flat" | "inset"');
    await expect(card(page)).toContainText("Default");
    await expect(card(page)).toContainText("--layout");
    await expect(card(page)).toContainText("CLI, Studio");
    await expect(card(page).locator("[data-option-snippet]")).toContainText('"style": "inset"');
    await expect(card(page).getByRole("link", { name: "Layout tokens →" })).toBeVisible();
  });

  test("a key line selects its option in the card and the table", async ({ page }) => {
    const line = example(page).getByRole("button", { name: /show primitives$/ });
    await line.focus();
    await page.keyboard.press("Enter");
    await expect(line).toHaveAttribute("aria-pressed", "true");
    await expect(card(page)).toContainText('"base-ui" | "radix"');
    await expect(
      options(page).locator('tr[data-selected], tr[aria-selected="true"]'),
    ).toContainText("primitives");
    await expect(page).toHaveURL(/#primitives$/);
  });

  test("a hash link opens the page on that key", async ({ page }) => {
    // A link from elsewhere loads the page fresh. Changing only the hash of the page the hook just
    // opened can land before it hydrates, when Next.js writes back the address it started with.
    await page.goto("about:blank");
    await page.goto("/docs/kolam-json#iconLibrary");
    await expect(card(page)).toContainText("iconLibrary");
    // Every pack the format accepts, not only the best known.
    for (const pack of ["lucide", "phosphor", "tabler", "heroicons", "remix", "hugeicons"]) {
      await expect(card(page)).toContainText(`"${pack}"`);
    }
  });

  test("filters the options and offers to clear a filter that matches nothing", async ({
    page,
  }) => {
    const filter = page.getByPlaceholder("Filter, e.g. tailwind");
    await filter.fill("tailwind");
    await expect(options(page).locator("tbody tr")).toHaveCount(2);
    await expect(options(page).locator("tbody tr").nth(0)).toContainText("tailwind.css");
    await expect(options(page).locator("tbody tr").nth(1)).toContainText("tailwind.prefix");
    await expect(options(page)).not.toContainText("baseColor");

    await filter.fill("no such key");
    await expect(page.getByText("No options match")).toBeVisible();
    await page.getByRole("button", { name: "Clear filter" }).click();
    await expect(filter).toHaveValue("");
    await expect(options(page).locator("tbody tr").first()).toContainText("$schema");
  });

  test("copies the example, and the page as Markdown", async ({ page }) => {
    await page.getByRole("button", { name: "Copy kolam.json" }).click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(JSON.parse(copied)).toMatchObject({ style: "flat", primitives: "base-ui" });
    expect(copied.split("\n")).toHaveLength(26);

    const copyPage = page.getByRole("button", { name: /Copy page as Markdown|Copied/ });
    await copyPage.click();
    await expect(copyPage).toContainText("Copied");
    const markdown = await page.evaluate(() => navigator.clipboard.readText());
    expect(markdown).toContain("# kolam.json");
    expect(markdown).toContain("| `tailwind.css` |");
    await expect(copyPage).toContainText("Copy page as Markdown", { timeout: 4000 });

    const edit = page.getByRole("link", { name: "Edit on GitHub" });
    await expect(edit).toHaveAttribute("href", /content\/docs\/kolam-json\.mdx$/);
    await expect(edit).toHaveAttribute("target", "_blank");
  });
});

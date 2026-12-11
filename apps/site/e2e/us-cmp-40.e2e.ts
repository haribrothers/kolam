import { expect, type Page, test } from "@playwright/test";

const cards = (page: Page) => page.getByTestId("component-card");

test.describe("US-CMP-40 Cover every shadcn/ui component and more", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const [shadcn, kolam] of [
    ["Command", "Command palette"],
    ["Sonner", "Toast"],
    ["Empty", "Empty state"],
    ["Form", "Field"],
  ] as const) {
    test(`finds ${kolam} when the index is filtered for "${shadcn}"`, async ({ page }) => {
      await page.goto("/docs/components");
      await page.getByRole("searchbox", { name: "Filter components" }).fill(shadcn);
      await expect(cards(page).getByRole("link", { name: kolam, exact: true })).toBeVisible();
    });
  }

  test("maps each shadcn/ui component to its Kolam item on the coverage page", async ({ page }) => {
    await page.goto("/docs/components");
    await page.getByRole("link", { name: "See the Kolam item for each of its components" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/shadcn$/);
    await expect(page.getByRole("heading", { level: 1, name: "shadcn/ui coverage" })).toBeVisible();
    const rows = page.getByRole("table").locator("tbody tr");
    await expect(rows).toHaveCount(66);
    const sonner = rows.filter({ hasText: /^Sonner/ });
    await expect(sonner.getByRole("link", { name: "Toast" })).toHaveAttribute(
      "href",
      "/docs/components/toast",
    );
    // Chart and Data table shipped in phase 3, so every row now links to its Kolam item.
    await expect(
      rows.filter({ hasText: /^Chart/ }).getByRole("link", { name: "Chart" }),
    ).toHaveAttribute("href", "/docs/components/chart");
    const extras = page.getByRole("region", { name: "Only in Kolam" });
    await expect(extras.getByRole("link", { name: "Color picker" })).toBeVisible();
  });

  test("serves the coverage page as Markdown", async ({ request }) => {
    const response = await request.get("/docs/components/shadcn.md");
    expect(response.status()).toBe(200);
    const markdown = await response.text();
    expect(markdown).toContain("# shadcn/ui coverage");
    expect(markdown).toContain("| Sonner | [Toast](");
  });
});

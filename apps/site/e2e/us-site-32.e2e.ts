import { expect, test } from "@playwright/test";

// These run against the staging build, which includes internal pages. What a production build
// leaves out is covered by the unit tests of the build check and the page filter.
test.describe("US-SITE-32 Preview badges and unreleased pages", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("includes internal pages, their search entries and llms.txt lines on staging", async ({
    page,
    request,
  }) => {
    const response = await page.goto("/docs/installation");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex");
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain("[Installation](https://staging.kolamui.com/docs/installation)");
    const results = await (await request.get("/api/search?query=installation")).json();
    expect(results.map((result: { url: string }) => result.url)).toContain("/docs/installation");
  });

  test("puts the Preview badge by the title, a label in the sidebar and the banner", async ({
    page,
  }) => {
    await page.goto("/system/docs-states");
    const preview = page.locator("header").filter({ hasText: "Data table" });
    await expect(preview.getByRole("heading", { level: 1 })).toHaveText("Data table");
    await expect(preview.getByText("Preview", { exact: true })).toBeVisible();
    await expect(preview.locator("[data-slot=alert]")).toContainText(
      "This is a preview. Its API may change before it's stable.",
    );
    await expect(page.getByRole("link", { name: "Data table Preview" })).toBeVisible();

    const stable = page.locator("header").filter({ hasText: "Button" });
    await expect(stable.getByText("Preview", { exact: true })).toHaveCount(0);
    await expect(stable.getByText("This is a preview.")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Button", exact: true })).toBeVisible();
  });

  test("shows the Preview chip by the logo while Kolam is below 1.0, linking the changelog", async ({
    page,
  }) => {
    for (const path of ["/", "/docs", "/legal/terms"]) {
      await page.goto(path);
      const chip = page.getByRole("banner").getByRole("link", { name: /^Preview/ });
      await expect(chip).toBeVisible();
      await expect(chip).toHaveAttribute("href", "/changelog");
    }
  });
});

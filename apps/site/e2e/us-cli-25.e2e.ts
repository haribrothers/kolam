import { expect, test } from "@playwright/test";

const steps = [
  "1 · List your items in kolam-registry.json",
  "2 · Build",
  "3 · Host the files",
  "4 · Install from it",
];

test.describe("US-CLI-25 Read the Publish a registry docs page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/publish-a-registry");
  });

  test("shows the four steps, on the page and in the outline", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(steps);
    const outline = page.getByRole("navigation", { name: "On this page" }).last();
    await expect(outline.getByRole("link")).toHaveText(steps);
  });

  test("lists every item type", async ({ page }) => {
    const types = page.locator('section[aria-labelledby="item-types"]');
    await expect(types.locator("dt")).toHaveText([
      "component",
      "block",
      "theme",
      "hook",
      "template",
      "lib",
      "skill",
      "motion-preset",
      "effect",
      "look",
    ]);
    await expect(types.locator("dd").nth(6)).toHaveText("Guidance files for coding agents");
  });

  test("the build output shows each item's built JSON", async ({ page }) => {
    const output = page.getByRole("region", { name: "kolam build output" });
    await expect(output).toContainText("✔ public/r/index.json index of 3 items");
    expect((await output.locator("div.whitespace-pre").allTextContents()).at(-1)).toBe(
      "✔ public/r/index.json index of 3 items",
    );
    const lines = output.getByRole("button");
    await expect(lines).toHaveCount(3);
    await expect(lines.first()).toHaveAttribute("aria-pressed", "true");
    const built = page.locator("[data-built-json]");
    await expect(built).toHaveAttribute("data-built-json", "data-card");

    for (const name of ["acme-theme", "invoice-01", "data-card"]) {
      const line = output.getByRole("button").filter({ hasText: `public/r/${name}.json` });
      await line.click();
      await expect(line).toHaveAttribute("aria-pressed", "true");
      await expect(output.getByRole("button", { pressed: true })).toHaveCount(1);
      await expect(built).toHaveAttribute("data-built-json", name);
      await expect(built).toContainText(`public/r/${name}.json`);
      await expect(built).toContainText('"version"');
      await expect(built).toContainText('"status"');
      if (name !== "acme-theme") await expect(built).toContainText('"sha256": "sha256-');
    }
  });

  test("explains hosting, private registries and installing", async ({ page }) => {
    await expect(
      page.getByText("$ curl -s https://design.acme.example/r/data-card.json | head -3"),
    ).toBeVisible();
    const callout = page.getByRole("alert").or(page.locator('[data-slot="alert"]')).filter({
      hasText: "Keeping it private?",
    });
    await expect(callout.first()).toContainText(
      "Put the files behind any check that reads a request header. Consumers pass the token with a headers entry in kolam.json.",
    );
    await expect(page.getByText("$ npx kolamui@latest add @acme/data-card")).toBeVisible();
    await expect(page.locator("main")).not.toContainText("Kolam Cloud");
  });

  test("links to the pages before and after it", async ({ page }) => {
    const pager = page.getByRole("navigation", { name: "Previous and next pages" });
    await expect(pager.getByRole("link", { name: "Build on Kolam" })).toHaveAttribute(
      "href",
      "/docs/build-on-kolam",
    );
    await expect(pager.getByRole("link", { name: "AI & MCP" })).toHaveAttribute(
      "href",
      "/docs/ai-mcp",
    );
  });

  test("long JSON lines scroll inside their block, never the page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    const pre = page.locator("[data-built-json] pre");
    expect(await pre.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  });
});

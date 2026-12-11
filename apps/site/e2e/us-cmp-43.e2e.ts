import { expect, test } from "@playwright/test";
import { stagingToken } from "../playwright.config";
import { pagePaths } from "./items";

test.describe("US-CMP-43 Build every component page from one template", () => {
  test("gives every component a page and every one with a category an index card", async ({
    page,
    request,
  }) => {
    // Effects have their own pages at /effects/<name>.
    for (const path of await pagePaths()) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
    }
    await page.goto("/docs/components");
    await expect(page.getByTestId("component-card")).toHaveCount(82);
  });

  test("renders each extra demo file as an example on the preview route", async ({ page }) => {
    await page.goto("/preview/dialog?example=destructive-confirmation");
    await expect(page.getByRole("dialog", { name: "Delete project?" })).toBeVisible();
  });

  test("serves the page's summary, install command, props and accessibility as /r/<name>.md", async ({
    request,
  }) => {
    const response = await request.get("/r-staging/dialog.md", {
      headers: { Authorization: `Bearer ${stagingToken}` },
    });
    expect(response.status()).toBe(200);
    const markdown = await response.text();
    expect(markdown).toContain("A window over the page that asks for the person’s attention.");
    expect(markdown).toContain("npx kolamui add dialog");
    expect(markdown).toContain("| `adaptive` |");
    expect(markdown).toContain("## Accessibility");
  });

  test("serves the same Markdown at the page's own .md address", async ({ request }) => {
    const page = await request.get("/docs/components/dialog.md");
    const served = await request.get("/r-staging/dialog.md", {
      headers: { Authorization: `Bearer ${stagingToken}` },
    });
    expect(page.status()).toBe(200);
    expect(await page.text()).toBe(await served.text());
  });

  test("copies the same Markdown as /r/<name>.md with Copy as Markdown", async ({
    page,
    context,
    request,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/docs/components/dialog");
    await page.getByRole("button", { name: "Copy as Markdown" }).click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const served = await request.get("/r-staging/dialog.md", {
      headers: { Authorization: `Bearer ${stagingToken}` },
    });
    expect(copied).toBe(await served.text());
  });

  test("copies a prompt with the install command and the files it adds", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/docs/components/dialog");
    await page.getByRole("button", { name: "Copy prompt" }).click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("npx kolamui add dialog");
    expect(copied).toContain(
      "Adds components/ui/dialog.tsx and, if missing, button, drawer and icon.",
    );
  });
});

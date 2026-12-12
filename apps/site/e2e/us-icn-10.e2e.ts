import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

const seedField = (page: Page) => page.getByRole("textbox", { name: "Name or seed" });
const preview = (page: Page) => page.getByTestId("avatar-preview");
const code = (page: Page) => page.getByTestId("avatar-code");

test.describe("US-ICN-10 avatar generator", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/avatars");
    await expect(page.getByRole("heading", { level: 1, name: "Avatar generator" })).toBeVisible();
  });

  test("redraws the preview as the seed is typed", async ({ page }) => {
    const before = await preview(page).innerHTML();
    await seedField(page).fill("Asha Kumar");
    await expect(preview(page)).toHaveAttribute("data-seed", "Asha Kumar");
    expect(await preview(page).innerHTML()).not.toBe(before);
    await expect(code(page)).toContainText('seed="Asha Kumar"');
  });

  test("switches the preview and the twelve samples to the chosen style and shape", async ({
    page,
  }) => {
    const samples = page.getByTestId("avatar-sample");
    await expect(samples).toHaveCount(12);
    await expect(samples.first()).toContainText("Ananya");
    await expect(samples.last()).toContainText("Tara");
    await page.getByRole("radio", { name: "Initials" }).click();
    await expect(preview(page).locator("text")).toHaveText("VR");
    await expect(samples.first().locator("text")).toHaveText("A");
    await expect(code(page)).toContainText('fallback="initials"');
    await page.getByRole("radio", { name: "Geometric" }).click();
    await expect(preview(page).locator("text")).toHaveCount(0);
    await expect(code(page)).toContainText('fallback="geometric"');
    await page.getByRole("radio", { name: "Rounded square" }).click();
    await expect(preview(page).locator("rect").first()).toHaveAttribute("rx", "12");
    await expect(samples.first().locator("rect").first()).toHaveAttribute("rx", "12");
    await expect(code(page)).toContainText('shape="square"');
    await expect(code(page)).toContainText('seed="Vikram Rao"');
  });

  test("downloads the avatar as SVG and as a 512 × 512 PNG", async ({ page }) => {
    const [svg] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download SVG" }).click(),
    ]);
    expect(svg.suggestedFilename()).toBe("avatar-vikram-rao.svg");
    const text = await readFile((await svg.path()) as string, "utf8");
    expect(text).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="512" height="512"/);
    // A file can't read the theme, so its colours are resolved.
    expect(text).not.toContain("var(--");

    const [png] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PNG" }).click(),
    ]);
    expect(png.suggestedFilename()).toBe("avatar-vikram-rao.png");
    const bytes = await readFile((await png.path()) as string);
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");
    expect(bytes.readUInt32BE(16)).toBe(512);
    expect(bytes.readUInt32BE(20)).toBe(512);
  });

  test("turns both downloads off while the seed is empty", async ({ page }) => {
    await seedField(page).fill("");
    await expect(page.getByRole("button", { name: "Download SVG" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Download PNG" })).toBeDisabled();
  });

  test("goes to the illustrations gallery from the section tabs", async ({ page }) => {
    await page.getByRole("tab", { name: "Illustrations" }).click();
    await expect(page).toHaveURL(/\/illustrations$/);
  });
});

test.describe("US-ICN-10 the Avatar docs page links to the generator", () => {
  test("shows the link under the preview and opens /avatars", async ({ page }) => {
    await page.goto("/docs/components/avatar");
    const link = page.getByRole("link", { name: "Design avatars in the generator" });
    await expect(link).toBeVisible();
    const preview = await page.getByRole("region", { name: "Avatar preview" }).boundingBox();
    const under = await link.boundingBox();
    expect(under?.y ?? 0).toBeGreaterThanOrEqual((preview?.y ?? 0) + (preview?.height ?? 0));
    await link.click();
    await expect(page).toHaveURL(/\/avatars$/);
    await expect(page.getByRole("heading", { level: 1, name: "Avatar generator" })).toBeVisible();
  });

  test("no other component page shows it", async ({ page }) => {
    await page.goto("/docs/components/button");
    await expect(page.getByRole("heading", { level: 1, name: "Button" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Design avatars in the generator" })).toHaveCount(
      0,
    );
  });
});

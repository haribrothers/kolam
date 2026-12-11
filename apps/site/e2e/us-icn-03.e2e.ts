import { expect, test } from "@playwright/test";

test.describe("US-ICN-03 copy an icon as JSX or SVG", () => {
  test.use({ viewport: { width: 1440, height: 950 } });

  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/icons");
    await expect(page.getByRole("heading", { level: 2, name: "calendar" })).toBeVisible();
  });

  test("copies <Icon name> and confirms for two seconds", async ({ page }) => {
    const button = page.getByRole("button", { name: "Copy JSX" });
    await button.click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      '<Icon name="calendar" />',
    );
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copied" })).toBeHidden({ timeout: 3000 });
  });

  test("copies a 24 × 24 SVG in currentColor at the current stroke width", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "Stroke" });
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuenow", "2.5");
    await page.getByRole("button", { name: "Copy SVG" }).click();
    const svg = await page.evaluate(() => navigator.clipboard.readText());
    expect(svg).toMatch(/^<svg /);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('width="24"');
    expect(svg).toContain('height="24"');
    expect(svg).toContain('viewBox="0 0 24 24"');
    expect(svg).toContain('stroke="currentColor"');
    expect(svg).toContain('stroke-width="2.5"');
    expect(svg).not.toMatch(/class=|data-|aria-/);
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  });

  test("shows the project import, the tree-shaken import and the kolam.json line", async ({
    page,
  }) => {
    const code = page.locator("pre code").first();
    await expect(code).toContainText('import { Icon } from "@/components/ui/icon"');
    await expect(code).toContainText('<Icon name="calendar" />');
    await expect(code).toContainText('import { Calendar } from "@kolamui/icons"');
    await expect(code).toContainText('"iconLibrary": "lucide"');
    await page.getByRole("searchbox", { name: "Search icons" }).fill("map");
    await page.locator('[data-icon-tile="map-pin"]').click();
    await page.getByLabel("Pack", { exact: true }).click();
    await page.getByRole("option", { name: "Tabler", exact: true }).click();
    await expect(code).toContainText('import { MapPin } from "@kolamui/icons"');
    await expect(code).toContainText('"iconLibrary": "tabler"');
  });

  test("copies an icon outside the Kolam names as the pack's own import and element", async ({
    page,
  }) => {
    await page.getByRole("searchbox", { name: "Search icons" }).fill("rocket");
    await page.locator('[data-pack-tile="Rocket"]').click();
    const code = page.locator("pre code").first();
    await expect(code).toHaveText('import { Rocket } from "lucide-react"\n\n<Rocket />');
    await page.getByRole("button", { name: "Copy JSX" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'import { Rocket } from "lucide-react"\n\n<Rocket />',
    );
  });
});

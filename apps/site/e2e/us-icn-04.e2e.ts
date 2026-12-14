import { expect, test } from "@playwright/test";

const choices = [
  ["Lucide (default)", "Clean 2 px strokes. Matches Kolam’s look out of the box."],
  ["Phosphor", "Six weights from thin to fill. Friendly, rounded shapes."],
  ["Tabler", "Large outline set. Good for dense dashboards."],
  ["Heroicons", "Outline and solid. Smaller set, very consistent."],
  ["Remix Icon", "Line and fill pairs with sharper corners."],
  ["Hugeicons", "Very large set across many styles."],
  ["Your own SVGs", "A folder of icons with fallback to a pack."],
] as const;

test.describe("US-ICN-04 choose an icon pack", () => {
  test("lists the seven choices with their descriptions", async ({ page }) => {
    await page.goto("/docs/icons");
    await expect(page.getByRole("heading", { level: 1, name: "Icon packs" })).toBeVisible();
    const group = page.getByRole("radiogroup", { name: "Choose a pack" });
    await expect(group.getByRole("radio")).toHaveCount(7);
    for (const [label, description] of choices) {
      await expect(group.getByRole("radio", { name: label })).toBeVisible();
      await expect(group.getByText(description)).toBeVisible();
    }
  });

  test("shows the chosen pack's command", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/icons");
    const command = page.getByTestId("icon-pack-command");
    await expect(command).toContainText("npx kolamui icons use lucide");
    await page.getByRole("radio", { name: "Phosphor" }).click();
    await expect(command).toContainText("npx kolamui icons use phosphor");
    // The kolam.json line is a dimmed comment inside the docs code block, whose Copy is inside it.
    await expect(command.getByText('# kolam.json → "iconLibrary": "phosphor"')).toHaveClass(
      /text-code-comment/,
    );
    await command.getByRole("button", { name: "Copy code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui icons use phosphor",
    );
    await page.getByRole("radio", { name: "Your own SVGs" }).click();
    await expect(command).toContainText("npx kolamui icons add-pack ./brand-icons --name brand");
  });
});

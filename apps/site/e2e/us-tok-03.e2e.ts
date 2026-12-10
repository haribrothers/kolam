import { readFile } from "node:fs/promises";
import { tokens } from "@kolamui/tokens";
import { expect, test } from "@playwright/test";
import { tokenReference } from "../src/lib/token-reference";

test.describe("US-TOK-03 Look up any token on the reference page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the three tier cards in order", async ({ page }) => {
    await page.goto("/docs/theming");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Theming and tokens");
    const tiers = page.getByRole("list", { name: "Token tiers" }).getByRole("listitem");
    await expect(tiers).toHaveText([
      /^1 · PrimitiveRaw values with no meaning\.--k-vermilion-500: #E0502A$/,
      /^2 · SemanticWhat a value is for\. Themes swap these\.--accent: var\(--k-vermilion-500\)$/,
      /^3 · ComponentOne part of one component\. Optional\.--button-radius: var\(--radius-md\)$/,
    ]);
  });

  test("lists every token of the picked tab and no others", async ({ page }) => {
    await page.goto("/docs/theming");
    const tabs = page.getByRole("tablist", { name: "Token groups" }).getByRole("tab");
    await expect(tabs).toHaveText([
      "Colour",
      "Type",
      "Space & size",
      "Radius",
      "Shadow",
      "Look",
      "Layout",
      "Motion",
    ]);
    const groups = tokenReference(tokens);
    for (const [label, key] of [
      ["Colour", "colour"],
      ["Radius", "radius"],
      ["Look", "look"],
      ["Motion", "motion"],
    ] as const) {
      await page.getByRole("tab", { name: label }).click();
      // The picked tab's own panel: the previous one can still be on the page for a moment.
      const panel = page.getByRole("tabpanel", { name: label });
      await expect(panel).toBeVisible();
      // The colour tab collapses its rarely changed groups: open them to see every row.
      for (const trigger of await panel.locator("[data-colour-group-trigger]").all()) {
        await trigger.click();
      }
      const rows = panel.locator("tbody tr");
      await expect(rows).toHaveCount(groups[key].length);
      if (key !== "colour") {
        await expect(rows.first().locator("td").first()).toHaveText(groups[key][0]?.token ?? "");
      }
    }
  });

  test("shows Token, Light, Dark, Tailwind and Used for on the Colour tab", async ({ page }) => {
    await page.goto("/docs/theming");
    const table = page.getByRole("table", { name: "Grounds and surfaces colour tokens" });
    await expect(table.locator("thead th")).toHaveText([
      "Token",
      "Light",
      "Dark",
      "Tailwind",
      "Used for",
    ]);
    const background = table.locator('tr[data-token="background"] td');
    await expect(background).toHaveText([
      "--background",
      "#FFFFFF",
      "#0F0F11",
      "bg-background",
      "Page background",
    ]);
  });

  test("groups the colours, everyday ones first and the rarely changed ones collapsed", async ({
    page,
  }) => {
    await page.goto("/docs/theming");
    const groups = page.locator("[data-colour-group]");
    await expect(groups).toHaveCount(8);
    expect(
      await groups.evaluateAll((els) => els.map((el) => el.getAttribute("data-colour-group"))),
    ).toEqual(["grounds", "text", "brand", "states", "status", "code", "data", "component"]);
    const code = page.locator("[data-colour-group-trigger=code]");
    await expect(code).toHaveAttribute("aria-expanded", "false");
    await expect(code).toContainText("rarely changed");
    await code.click();
    await expect(page.getByRole("table", { name: "Code colour tokens" })).toBeVisible();
  });

  test("leads with the six theme settings, each with its options and command", async ({ page }) => {
    await page.goto("/docs/theming");
    const settings = page.getByRole("list", { name: "Theme settings" }).locator("> li");
    await expect(settings.locator("h3")).toHaveText([
      "1Accent",
      "2Neutral",
      "3Primary",
      "4Radius",
      "5Fonts",
      "6Look",
    ]);
    await expect(page.locator("[data-setting=neutral] [data-option]")).toHaveText([
      "stone",
      "zinc",
      "slate",
      "tinted",
    ]);
    await expect(page.locator("[data-setting=accent] pre")).toHaveText(
      "$ npx kolamui theme set accent=#2F6FB0",
    );
  });

  test("US-TOK-14: the sixth setting is the look, with its five looks and command", async ({
    page,
  }) => {
    await page.goto("/docs/theming");
    const look = page.locator("[data-setting=look]");
    await expect(look.locator("[data-option]")).toHaveText([
      /Flat/,
      /Glass/,
      /Brutal/,
      /Material-style/,
      /Enterprise-sharp/,
    ]);
    await expect(look.locator("pre")).toHaveText("$ npx kolamui theme set look=glass");
  });

  test("ends a checked token's use with its contrast ratio", async ({ page }) => {
    await page.goto("/docs/theming");
    await expect(page.locator('tr[data-token="muted-foreground"] td').last()).toHaveText(
      "Secondary text (6.4:1)",
    );
  });

  test("lists the layout tokens with their values and notes", async ({ page }) => {
    await page.goto("/docs/theming");
    await page.getByRole("tab", { name: "Layout" }).click();
    const table = page.getByRole("table", { name: "Layout tokens" });
    for (const [name, value] of [
      ["layout-style", "flat"],
      ["inset-ground", ""],
      ["container", "1240px"],
      ["sidebar-width", "240px"],
      ["sidebar-collapsed", "56px"],
      ["docs-nav-width", "248px"],
    ]) {
      const row = table.locator(`tr[data-token="${name}"]`);
      await expect(row).toBeVisible();
      if (value) await expect(row.locator("td").nth(1)).toContainText(value);
      await expect(row.locator("td").last()).not.toBeEmpty();
    }
  });

  test("moves between tabs with Right, Left, Home and End", async ({ page }) => {
    await page.goto("/docs/theming");
    const tab = (name: string) => page.getByRole("tab", { name, exact: true });
    await tab("Colour").focus();
    await page.keyboard.press("ArrowRight");
    await expect(tab("Type")).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowLeft");
    await expect(tab("Colour")).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("End");
    await expect(tab("Motion")).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Home");
    await expect(tab("Colour")).toHaveAttribute("aria-selected", "true");
  });

  test("copies what kolam init writes to the CSS file", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/theming");
    await page
      .getByRole("heading", { name: "What init adds to your CSS" })
      .scrollIntoViewIfNeeded();
    const block = page.locator("[data-theme-block]");
    await block.getByRole("button", { name: "Copy code" }).click();
    const recorded = JSON.parse(await readFile(".generated/init-output.json", "utf8"));
    const written: string = recorded.frameworks.next.themeBlock;
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(written.trimEnd());
    expect(written.startsWith("/* kolam:theme kolam */")).toBe(true);
  });
});

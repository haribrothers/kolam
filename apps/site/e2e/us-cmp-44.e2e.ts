import { expect, test } from "@playwright/test";

test.describe("US-CMP-44 Read a component page on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("shows the menu button, logo and search, with no side menu or On this page", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "kolam" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Search", exact: true })).toBeVisible();
    await expect(header.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Components" })).toBeHidden();
    await expect(page.getByRole("navigation", { name: "On this page" })).toBeHidden();
  });

  test("stretches the Preview and Code tabs, with their icons, across the preview", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    const section = await page.locator("#preview").boundingBox();
    for (const name of ["Preview", "Code"]) {
      await expect(page.getByRole("tab", { name }).locator("svg")).toHaveCount(1);
    }
    const preview = await page.getByRole("tab", { name: "Preview" }).boundingBox();
    const code = await page.getByRole("tab", { name: "Code" }).boundingBox();
    if (!section || !preview || !code) throw new Error("the preview didn't render");
    expect(preview.width + code.width).toBeGreaterThan(section.width - 40);
    expect(Math.abs(preview.width - code.width)).toBeLessThan(2);
    await expect(page.getByRole("combobox", { name: "Theme" })).toBeHidden();
  });

  test("shows the dialog as a bottom drawer with Save changes above Cancel", async ({ page }) => {
    await page.goto("/docs/components/dialog?example=with-a-form");
    const frame = page.frameLocator('[data-testid="component-preview"]');
    const drawer = frame.locator('[data-slot="drawer-content"]');
    await expect(drawer).toBeVisible();
    // Both buttons measured at once, so the drawer's slide-in can't skew one of them.
    const stacked = () =>
      drawer.evaluate((element) => {
        const box = (name: string) =>
          [...element.querySelectorAll("button")]
            .find((button) => button.textContent?.trim() === name)
            ?.getBoundingClientRect();
        const save = box("Save changes");
        const cancel = box("Cancel");
        if (!save || !cancel) return false;
        return save.bottom <= cancel.top && Math.abs(save.left - cancel.left) < 2;
      });
    await expect.poll(stacked).toBe(true);
  });

  test("lists every example in the example select, and shows All variants in one column", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    await page.getByRole("combobox", { name: "Example" }).click();
    await expect(page.getByRole("option")).toHaveText([
      "Default",
      "With a form",
      "Destructive confirmation",
      "Scrollable content",
      "Nested dialog",
      "Drawer on phones",
      "All variants",
    ]);
    await page.getByRole("option", { name: "All variants" }).click();
    await expect(page).toHaveURL(/\?example=all-variants$/);
    const panels = page
      .frameLocator('[data-testid="component-preview"]')
      .locator("[data-states-sheet] > .grid > *");
    await expect(panels.first()).toBeVisible();
    const lefts = await panels.evaluateAll((elements) =>
      elements.map((element) => Math.round(element.getBoundingClientRect().left)),
    );
    expect(lefts.length).toBeGreaterThan(1);
    expect(new Set(lefts).size).toBe(1);
  });

  test("shows each prop as a card with its name, type, default and description, all of them", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    const cards = page.getByTestId("props-cards").getByRole("listitem");
    await expect(page.getByTestId("props-table")).toBeHidden();
    await expect(cards.first()).toBeVisible();
    const adaptive = cards.filter({ hasText: /^adaptive/ });
    await expect(adaptive).toContainText('"auto" | "dialog" | "drawer" · default "auto"');
    await expect(adaptive).toContainText("opens as a bottom drawer under 640 px");
    const tableRows = await page.getByTestId("props-table").locator("tbody tr").count();
    await expect(cards).toHaveCount(tableRows);
    const names = await page
      .getByTestId("props-table")
      .locator("tbody tr td:first-child")
      .allTextContents();
    for (const name of names)
      await expect(cards.filter({ hasText: name.trim() })).not.toHaveCount(0);
  });

  test("opens the docs navigation as a sheet from the left", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await page.getByRole("button", { name: "Docs menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Docs" });
    await expect(sheet).toBeVisible();
    const menu = sheet.getByRole("navigation", { name: "Components" });
    await expect(menu).toContainText("Overlays");
    await expect(menu.getByRole("link", { name: "Dialog", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(menu.getByRole("link", { name: "All components" })).toBeVisible();
    await expect(sheet.getByRole("navigation", { name: "Docs" })).toBeVisible();
    await expect.poll(async () => Math.round((await sheet.boundingBox())?.x ?? -1)).toBe(0);
  });

  test("folds the Customise rail into a closed row under the stage; open, it has Style and Props, Style without Device, and Reset (D-200, D-211)", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    const panel = page.getByTestId("customise-panel");
    const toggle = panel.getByRole("button", { name: "Customise" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const stage = await page.getByTestId("preview-stage").boundingBox();
    expect(Math.round(stage?.height ?? 0)).toBe(448);
    const row = await panel.boundingBox();
    expect(row?.y ?? 0).toBeGreaterThanOrEqual((stage?.y ?? 0) + (stage?.height ?? 0));
    await expect(panel.getByRole("button", { name: "Reset" })).toBeHidden();
    await expect(panel.getByRole("tablist", { name: "Customise" })).toBeHidden();
    await expect(page.getByRole("combobox", { name: "Theme" })).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(panel.getByRole("button", { name: "Reset" })).toBeVisible();
    const tabs = panel.getByRole("tablist", { name: "Customise" });
    await expect(tabs.getByRole("tab")).toHaveText(["Style", "Props"]);
    await expect(page.getByRole("combobox", { name: "Theme" })).toBeVisible();
    await expect(panel.getByRole("group", { name: "Look" })).toBeVisible();
    await expect(panel.getByRole("group", { name: "Mode" })).toBeVisible();
    await expect(panel.getByRole("radiogroup", { name: "Primitives" })).toBeVisible();
    await expect(panel.getByRole("radiogroup", { name: "Device" })).toHaveCount(0);
    await panel.getByRole("button", { name: "Glass" }).click();
    const frame = page.frameLocator('[data-testid="component-preview"]');
    await expect(frame.locator('main[data-look="glass"][data-ready]')).toBeAttached();
    // Props shows the one instance, at the phone's own width.
    await tabs.getByRole("tab", { name: "Props" }).click();
    await expect(frame.locator("main[data-ready] [data-single-instance]")).toBeAttached();
    await panel.getByRole("switch", { name: "Required" }).click();
    await expect(page.getByTestId("stage-caption")).toHaveText(
      '<Field label="Email" required description="…">',
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });

  test("shows the stage at the phone's width whatever device was picked on a wider screen", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("kolam-docs-preview", JSON.stringify({ device: "tablet" })),
    );
    await page.goto("/docs/components/button");
    await expect(page.locator("[data-device-frame]")).toHaveCount(0);
    const stage = await page.getByTestId("preview-stage").boundingBox();
    const frame = await page.getByTestId("component-preview").boundingBox();
    expect(Math.abs((frame?.width ?? 0) - (stage?.width ?? 0))).toBeLessThan(2);
  });

  test("moves the copy buttons into a More menu on phones", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await expect(page.getByRole("button", { name: "Copy prompt" })).toBeHidden();
    await page.getByRole("button", { name: "More", exact: true }).click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem", { name: "Copy prompt" })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Copy as Markdown" })).toBeVisible();
  });

  test("scrolls the install command sideways instead of wrapping it", async ({ page }) => {
    await page.goto("/docs/components/date-range-picker");
    const command = page.getByRole("region", { name: "Installation" }).locator("pre");
    await expect(command).toHaveCSS("white-space", "pre");
    await expect(command).toHaveCSS("overflow-x", "auto");
  });
});

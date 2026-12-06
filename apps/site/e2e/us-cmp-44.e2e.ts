import { expect, test } from "@playwright/test";

test.describe("US-CMP-44 Read a component page on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("shows the menu button, logo and search, with no side menu or On this page", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "kolam" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Search docs" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Components" })).toBeHidden();
    await expect(page.getByRole("navigation", { name: "On this page" })).toBeHidden();
  });

  test("stretches the Preview and Code tabs across the preview", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const section = await page.locator("#preview").boundingBox();
    const preview = await page.getByRole("tab", { name: "Preview" }).boundingBox();
    const code = await page.getByRole("tab", { name: "Code" }).boundingBox();
    if (!section || !preview || !code) throw new Error("the preview didn't render");
    expect(preview.width + code.width).toBeGreaterThan(section.width - 40);
    expect(Math.abs(preview.width - code.width)).toBeLessThan(2);
    await expect(page.getByRole("combobox", { name: "Theme" })).toBeHidden();
  });

  test("shows the dialog as a bottom drawer with Save changes above Cancel", async ({ page }) => {
    await page.goto("/docs/components/dialog#example-with-a-form");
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

  test("lists the examples in one column", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const examples = page.getByRole("list", { name: "Examples" }).getByRole("button");
    await expect(examples).toHaveText([
      "Default",
      "With a form",
      "Destructive confirmation",
      "Scrollable content",
      "Nested dialog",
      "Drawer on phones",
      "All variants",
    ]);
    const boxes = await Promise.all((await examples.all()).map((button) => button.boundingBox()));
    const lefts = new Set(boxes.map((box) => Math.round(box?.x ?? -1)));
    expect(lefts.size).toBe(1);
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

  test("scrolls the install command sideways instead of wrapping it", async ({ page }) => {
    await page.goto("/docs/components/date-range-picker");
    const command = page.getByRole("region", { name: "Installation" }).locator("pre");
    await expect(command).toHaveCSS("white-space", "pre");
    await expect(command).toHaveCSS("overflow-x", "auto");
  });
});

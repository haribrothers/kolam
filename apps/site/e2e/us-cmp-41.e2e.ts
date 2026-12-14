import { expect, test } from "@playwright/test";

test.describe("US-CMP-41 Read a component page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the breadcrumb, title, summary and badges", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toHaveText(
      /Components\s*Overlays/,
    );
    await expect(page.getByRole("heading", { level: 1, name: "Dialog" })).toBeVisible();
    await expect(
      page.getByText(
        "A window over the page that asks for the person’s attention. On phones it opens as a drawer from the bottom.",
      ),
    ).toBeVisible();
    const badges = page.getByRole("list", { name: "About this component" });
    await expect(badges.getByRole("listitem")).toHaveText([
      "Base UI",
      "Radix available",
      "Adaptive",
      /Primitive API/,
    ]);
    await expect(badges.getByRole("link", { name: /Primitive API/ })).toHaveAttribute(
      "href",
      "https://base-ui.com/react/components/dialog",
    );
  });

  test("shows the install command with a copy button and what it adds", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const installation = page.getByRole("region", { name: "Installation" });
    await expect(installation.locator("pre")).toHaveText("$ npx kolamui add dialog");
    await expect(installation.getByRole("button", { name: "Copy code" })).toBeVisible();
    await expect(installation).toContainText(
      "Adds components/ui/dialog.tsx and, if missing, button, drawer and icon.",
    );
  });

  test("switches the preview to the example picked in the select and puts it in the URL", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    const select = page.getByRole("combobox", { name: "Example" });
    await select.click();
    await page.getByRole("option", { name: "Destructive confirmation" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/dialog\?example=destructive-confirmation$/);
    await expect(select).toHaveText(/Destructive confirmation/);
    const preview = page.getByTestId("component-preview");
    await expect(preview).toHaveAttribute("src", /example=destructive-confirmation/);
    await expect(
      page.frameLocator('[data-testid="component-preview"]').getByRole("dialog", {
        name: "Delete project?",
      }),
    ).toBeVisible();
  });

  test("opens the example named in the URL, and goes back to Default without the parameter", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog?example=destructive-confirmation");
    await expect(page.getByTestId("component-preview")).toHaveAttribute(
      "src",
      /example=destructive-confirmation/,
    );
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveText(
      /Destructive confirmation/,
    );
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "Default" }).click();
    await expect(page).toHaveURL(/\/docs\/components\/dialog$/);
    await expect(page.getByTestId("component-preview")).not.toHaveAttribute("src", /example=/);
  });

  test("still opens an example from an older #example- link, naming it with ?example=", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog#example-with-a-form");
    await expect(page.getByTestId("component-preview")).toHaveAttribute(
      "src",
      /example=with-a-form/,
    );
    await expect(page).toHaveURL(/\/docs\/components\/dialog\?example=with-a-form$/);
  });

  test("has no Examples section; the example names stay in the Markdown and llms-full.txt", async ({
    page,
    request,
  }) => {
    await page.goto("/docs/components/dialog");
    await expect(page.getByRole("region", { name: "Examples" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Examples" })).toHaveCount(0);
    const names = [
      "With a form",
      "Destructive confirmation",
      "Scrollable content",
      "Nested dialog",
      "Drawer on phones",
      "All variants",
    ];
    await page.getByRole("combobox", { name: "Example" }).click();
    await expect(page.getByRole("option")).toHaveText(["Default", ...names]);
    await page.keyboard.press("Escape");
    // The page as Markdown, which "Copy as Markdown" copies and llms-full.txt carries too.
    const markdown = await (await request.get("/docs/components/dialog.md")).text();
    const full = await (await request.get("/llms-full.txt")).text();
    for (const name of names) {
      expect(markdown).toContain(`- ${name}`);
      expect(full).toContain(`- ${name}`);
    }
  });

  test("lists each prop with its type, default and description", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const table = page.getByTestId("props-table");
    await expect(table.getByRole("columnheader")).toHaveText([
      "Prop",
      "Type",
      "Default",
      "Description",
    ]);
    const adaptive = table.getByRole("row").filter({ hasText: /^adaptive/ });
    await expect(adaptive.getByRole("cell")).toHaveText([
      "adaptive",
      '"auto" | "dialog" | "drawer"',
      '"auto"',
      /opens as a bottom drawer under 640 px/,
    ]);
  });

  test("lists the focus, keyboard, accessible-name and reduced-motion rules", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const notes = page.getByRole("region", { name: "Accessibility" }).getByRole("listitem");
    await expect(notes).toHaveText([
      /Focus moves into the dialog/,
      /Esc closes it/,
      /accessible name/,
      /reduced motion/,
    ]);
  });

  test("highlights the section in view in On this page", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const outline = page.getByRole("navigation", { name: "On this page" });
    await expect(outline.getByRole("link")).toHaveText([
      "Installation",
      "Props",
      "Motion moments",
      "Tokens",
      "Accessibility",
      "Changelog",
    ]);
    await page.locator("#props").scrollIntoViewIfNeeded();
    await page.evaluate(() => document.getElementById("props")?.scrollIntoView());
    await expect(outline.getByRole("link", { name: "Props" })).toHaveAttribute(
      "data-active",
      "true",
    );
  });

  test("lists every component by category, with the current one marked, and filters them", async ({
    page,
  }) => {
    await page.goto("/docs/components");
    const total = await page.getByTestId("component-card").count();
    await page.goto("/docs/components/dialog");
    const menu = page.getByRole("navigation", { name: "Components" });
    for (const category of ["Inputs & forms", "Overlays", "Navigation", "Date & time"]) {
      await expect(menu).toContainText(category);
    }
    // Every component on the index is listed, plus All components.
    await expect(menu.getByRole("link")).toHaveCount(total + 1);
    await expect(menu.getByRole("link", { name: "Calendar", exact: true })).toBeAttached();
    await expect(menu.getByRole("link", { name: "Button", exact: true })).toBeAttached();
    await expect(menu.getByRole("link", { name: "Dialog", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(menu.getByRole("link", { name: "All components" })).toHaveAttribute(
      "href",
      "/docs/components",
    );
    await menu.getByRole("searchbox", { name: "Filter components" }).fill("date");
    await expect(menu.getByRole("link").filter({ hasNotText: "All components" })).toHaveText([
      "Date picker",
      "Date range picker",
    ]);
  });

  test("lists the item's versions in the changelog", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await expect(page.getByRole("region", { name: "Changelog" })).toContainText("0.1.0");
  });
});

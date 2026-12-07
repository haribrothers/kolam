import { expect, type Page, test } from "@playwright/test";

const preview = (page: Page) => page.getByTestId("component-preview");
const frame = (page: Page) => page.frameLocator('[data-testid="component-preview"]');

test.describe("US-CMP-42 Preview a component in any theme, mode and width", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the example's source with a copy button under Code", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await page.getByRole("tab", { name: "Code" }).click();
    const source = page.getByTestId("example-source");
    await expect(source).toContainText('from "@/components/ui/dialog"');
    await expect(source).toContainText("export function DialogDemo()");
    await expect(page.getByRole("tabpanel").getByRole("button", { name: /Copy/ })).toBeVisible();
  });

  test("ends the examples with All variants: every state of the component, hover and focus held still", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    const examples = page.getByRole("list", { name: "Examples" }).getByRole("button");
    await expect(examples).toHaveText([
      "Default",
      "With icons",
      "Loading on submit",
      "Icon toolbar",
      "As a link",
      "All variants",
    ]);
    await examples.filter({ hasText: "All variants" }).click();
    await expect(page).toHaveURL(/#example-all-variants$/);
    await expect(preview(page)).toHaveAttribute("src", /example=all-variants/);
    const hovered = frame(page).locator("button[data-state-hover]").first();
    const plain = frame(page).getByRole("button", { name: "Default" });
    await expect(hovered).toBeVisible();
    const background = (locator: typeof plain) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await background(hovered)).not.toBe(await background(plain));
    await page.getByRole("tab", { name: "Code" }).click();
    const source = page.getByTestId("example-source");
    await expect(source).toContainText('variant="destructive"');
    await expect(source).not.toContainText("data-state-");
  });

  test("switches the preview and source between Base UI and Radix on the page, and keeps the choice", async ({
    page,
  }) => {
    await page.goto("/docs/components/item");
    const primitives = page.getByRole("radiogroup", { name: "Primitives" });
    await primitives.getByRole("radio", { name: "Radix" }).click();
    await expect(preview(page)).toHaveAttribute("src", /primitives=radix/);
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.getByTestId("example-source")).toContainText("asChild");
    await expect(page.getByTestId("example-source")).not.toContainText("render={");
    const stored = await page.evaluate(() => localStorage.getItem("kolam-docs-preview"));
    expect(JSON.parse(stored ?? "{}").primitives).toBe("radix");
    await page.goto("/docs/components/dialog");
    await expect(preview(page)).toHaveAttribute("src", /primitives=radix/);
  });

  test("keeps a Base UI-only component on Base UI and says so", async ({ page }) => {
    await page.goto("/docs/components/item");
    await page
      .getByRole("radiogroup", { name: "Primitives" })
      .getByRole("radio", { name: "Radix" })
      .click();
    await page.goto("/docs/components/combobox");
    const radix = page
      .getByRole("radiogroup", { name: "Primitives" })
      .getByRole("radio", { name: "Radix" });
    await expect(radix).toBeDisabled();
    await expect(page.locator("main")).toContainText("Base UI only");
    await expect(preview(page)).not.toHaveAttribute("src", /primitives=radix/);
  });

  test("lists the free built-in themes by display name", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await page.getByRole("combobox", { name: "Theme" }).click();
    await expect(page.getByRole("option")).toHaveText([
      "Kolam",
      "Neutral",
      "Turmeric",
      "Peacock",
      "Neel",
      "High contrast",
    ]);
  });

  test("re-renders the preview in another theme without reloading the page", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await page.evaluate(() => {
      (window as unknown as { stayed: boolean }).stayed = true;
    });
    await page.getByRole("combobox", { name: "Theme" }).click();
    await page.getByRole("option", { name: "Turmeric" }).click();
    await expect(preview(page)).toHaveAttribute("src", /theme=turmeric/);
    await expect(frame(page).locator('main[data-theme="turmeric"][data-ready]')).toBeAttached();
    expect(await page.evaluate(() => (window as unknown as { stayed?: boolean }).stayed)).toBe(
      true,
    );
  });

  test("switches the preview to dark mode with the moon button", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const moon = page.getByRole("button", { name: "Preview in dark mode" });
    await expect(moon).toHaveAttribute("aria-pressed", "false");
    await moon.click();
    await expect(moon).toHaveAttribute("aria-pressed", "true");
    await expect(preview(page)).toHaveAttribute("src", /mode=dark/);
    await expect(frame(page).locator('main[data-mode="dark"][data-ready]')).toBeAttached();
  });

  test("narrows to 390 px with the phone icon, where the dialog opens as a bottom drawer", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog#example-with-a-form");
    const width = page.getByRole("radiogroup", { name: "Preview width" });
    await expect(width.getByRole("radio", { name: "Desktop" })).toBeChecked();
    await width.getByRole("radio", { name: "Phone" }).click();
    await expect(width.getByRole("radio", { name: "Phone" })).toBeChecked();
    await expect.poll(async () => (await preview(page).boundingBox())?.width).toBe(390);
    const drawer = frame(page).locator('[data-slot="drawer-content"]');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("heading", { name: "Edit profile" })).toBeVisible();
  });

  test("keeps the theme and mode on the next component page", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await page.getByRole("combobox", { name: "Theme" }).click();
    await page.getByRole("option", { name: "Peacock" }).click();
    await page.getByRole("button", { name: "Preview in dark mode" }).click();
    await page.goto("/docs/components/button");
    await expect(page.getByRole("combobox", { name: "Theme" })).toHaveText(/Peacock/);
    await expect(page.getByRole("button", { name: "Preview in dark mode" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(preview(page)).toHaveAttribute("src", /theme=peacock&mode=dark/);
  });

  test("hides Open in v0 until v0 accepts a Kolam item URL", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await expect(page.getByRole("button", { name: "Copy prompt" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open in v0" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Open in v0" })).toHaveCount(0);
  });
});

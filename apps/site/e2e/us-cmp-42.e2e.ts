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
    await page.getByRole("combobox", { name: "Example" }).click();
    await expect(page.getByRole("option")).toHaveText([
      "Default",
      "With icons",
      "Loading on submit",
      "Icon toolbar",
      "As a link",
      "All variants",
    ]);
    await page.getByRole("option", { name: "All variants" }).click();
    await expect(page).toHaveURL(/\?example=all-variants$/);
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

  test("switches the preview to dark mode with the Mode control", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const mode = page.getByRole("group", { name: "Mode" });
    const dark = mode.getByRole("button", { name: "Dark" });
    await expect(mode.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(dark).toHaveAttribute("aria-pressed", "false");
    await dark.click();
    await expect(dark).toHaveAttribute("aria-pressed", "true");
    await expect(preview(page)).toHaveAttribute("src", /mode=dark/);
    await expect(frame(page).locator('main[data-mode="dark"][data-ready]')).toBeAttached();
  });

  test("narrows to 390 px with the phone icon, where the dialog opens as a bottom drawer", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog?example=with-a-form");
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
    await page.getByRole("group", { name: "Mode" }).getByRole("button", { name: "Dark" }).click();
    await page.goto("/docs/components/button");
    await expect(page.getByRole("combobox", { name: "Theme" })).toHaveText(/Peacock/);
    await expect(
      page.getByRole("group", { name: "Mode" }).getByRole("button", { name: "Dark" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(preview(page)).toHaveAttribute("src", /theme=peacock&mode=dark/);
  });

  test("hides Open in v0 until v0 accepts a Kolam item URL", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await expect(page.getByRole("button", { name: "Copy prompt" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open in v0" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Open in v0" })).toHaveCount(0);
  });
});

test.describe("US-CMP-42 The Customise rail, looks and an example's props (D-200)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const rail = (page: Page) => page.getByTestId("customise-panel");

  test("puts a 17rem Customise rail right of the stage, with Preview above Props and one Reset", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    const panel = rail(page);
    await expect(panel.getByRole("heading", { name: "Customise", level: 2 })).toBeVisible();
    const stage = await preview(page).boundingBox();
    const box = await panel.boundingBox();
    expect(Math.round(box?.width ?? 0)).toBe(272);
    expect(box?.x ?? 0).toBeGreaterThanOrEqual((stage?.x ?? 0) + (stage?.width ?? 0) - 1);
    const groups = panel.getByRole("group").filter({ has: page.locator("h3") });
    await expect(groups.locator("h3")).toHaveText(["Previewevery page", "Propsthis example"]);
    for (const name of ["Theme", "Look", "Mode", "Width", "Primitives"]) {
      await expect(panel.getByText(name, { exact: true }).first()).toBeVisible();
    }
    await expect(panel.getByRole("button", { name: "Reset" })).toHaveCount(1);
    // The bar keeps only the tabs, the example select and the copy buttons.
    const bar = page
      .locator("#preview [role=tablist]")
      .locator("xpath=ancestor::div[contains(@class, 'border-b')][1]");
    await expect(bar.getByRole("combobox", { name: "Example" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "Copy prompt" })).toBeVisible();
    await expect(bar.getByRole("combobox", { name: "Theme" })).toHaveCount(0);
  });

  test("shows five look tiles with Flat pressed, and draws the example in the picked look without a reload", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    const looks = rail(page).getByRole("group", { name: "Look" });
    const tiles = looks.getByRole("button");
    await expect(tiles).toHaveCount(5);
    for (const name of ["Flat", "Glass", "Brutal", "Material", "Enterprise"]) {
      await expect(looks.getByRole("button", { name })).toBeVisible();
    }
    await expect(looks.getByRole("button", { name: "Flat" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("tab", { name: "Code" }).click();
    const code = await page.getByTestId("example-source").textContent();
    await page.getByRole("tab", { name: "Preview" }).click();
    await page.evaluate(() => {
      (window as unknown as { stayed: boolean }).stayed = true;
    });
    await looks.getByRole("button", { name: "Brutal" }).click();
    await expect(looks.getByRole("button", { name: "Brutal" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(rail(page).getByTestId("look-name")).toHaveText("Brutal");
    await expect(preview(page)).toHaveAttribute("src", /look=brutal/);
    await expect(frame(page).locator('body[data-look="brutal"] main[data-ready]')).toBeAttached();
    expect(await page.evaluate(() => (window as unknown as { stayed?: boolean }).stayed)).toBe(
      true,
    );
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.getByTestId("example-source")).toHaveText(code ?? "");
  });

  test("keeps the look on the next component page, stored with theme and mode", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    await rail(page).getByRole("button", { name: "Material" }).click();
    await expect(preview(page)).toHaveAttribute("src", /look=material/);
    const stored = await page.evaluate(() => localStorage.getItem("kolam-docs-preview"));
    expect(JSON.parse(stored ?? "{}")).toMatchObject({ look: "material", theme: "kolam" });
    await page.goto("/docs/components/dialog");
    await expect(rail(page).getByRole("button", { name: "Material" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(preview(page)).toHaveAttribute("src", /look=material/);
  });

  test("builds the Props group from the example's controls and writes the changed props under the stage", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    const props = rail(page).getByRole("group", { name: "Props" });
    await expect(props.getByText("Label", { exact: true })).toBeVisible();
    for (const name of ["Required", "Description", "Error"]) {
      await expect(props.getByRole("switch", { name })).toBeVisible();
    }
    const caption = page.getByTestId("stage-caption");
    await expect(caption).toHaveText('<Field label="Email" description="…">');
    await props.getByRole("radio", { name: "Floating" }).click();
    await props.getByRole("switch", { name: "Required" }).click();
    await props.getByRole("switch", { name: "Description" }).click();
    await expect(caption).toHaveText('<Field label="Email" labelPlacement="floating" required>');
    await expect(preview(page)).toHaveAttribute(
      "src",
      /p\.labelPlacement=floating&p\.required=true&p\.description=false/,
    );
    const field = frame(page).locator('[data-slot=field][data-label-placement="floating"]');
    await expect(field).toBeVisible();
    await expect(field.getByRole("textbox", { name: /Email/ })).toHaveAttribute(
      "aria-required",
      "true",
    );
    // Props are never stored.
    const stored = await page.evaluate(() => localStorage.getItem("kolam-docs-preview") ?? "");
    expect(stored).not.toContain("labelPlacement");
  });

  test("starts the props from the defaults on another example, and leaves Props out where none are declared", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    const props = rail(page).getByRole("group", { name: "Props" });
    await props.getByRole("switch", { name: "Required" }).click();
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "Sign up form" }).click();
    await expect(preview(page)).toHaveAttribute("src", /example=sign-up-form/);
    await expect(rail(page).getByRole("group", { name: "Props" })).toHaveCount(0);
    await expect(page.getByTestId("stage-caption")).toHaveCount(0);
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "Default" }).click();
    await expect(props.getByRole("switch", { name: "Required" })).not.toBeChecked();
    await expect(preview(page)).not.toHaveAttribute("src", /p\./);
  });

  test("sets the Preview and Props groups back with Reset", async ({ page }) => {
    await page.goto("/docs/components/field");
    const panel = rail(page);
    await panel.getByRole("button", { name: "Glass" }).click();
    await panel.getByRole("group", { name: "Mode" }).getByRole("button", { name: "Dark" }).click();
    await panel.getByRole("switch", { name: "Error" }).click();
    await expect(preview(page)).toHaveAttribute("src", /mode=dark&look=glass&p\.error=true/);
    await panel.getByRole("button", { name: "Reset" }).click();
    await expect(panel.getByRole("button", { name: "Flat" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(panel.getByRole("switch", { name: "Error" })).not.toBeChecked();
    await expect(preview(page)).toHaveAttribute("src", "/preview/field");
  });
});

test.describe("US-CMP-42 Generated props, the Code tab and the folding rail (D-202)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const rail = (page: Page) => page.getByTestId("customise-panel");
  const props = (page: Page) => rail(page).getByRole("group", { name: "Props" });

  test("builds Button's Props group from its typed props: Variant (6), Size (4) and Loading", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    const group = props(page);
    const variant = group.getByRole("combobox", { name: "Variant" });
    await expect(variant).toHaveText(/default/i);
    await variant.click();
    await expect(page.getByRole("option")).toHaveText([
      "Default",
      "Secondary",
      "Outline",
      "Ghost",
      "Destructive",
      "Link",
    ]);
    await page.keyboard.press("Escape");
    const size = group.getByRole("radiogroup", { name: "Size" });
    await expect(size.getByRole("radio")).toHaveText(["sm", "md", "lg", "icon"]);
    await expect(size.getByRole("radio", { name: "md" })).toBeChecked();
    await expect(group.getByRole("switch", { name: "Loading" })).not.toBeChecked();
    await expect(group.getByRole("switch")).toHaveCount(1);
    await expect(page.getByTestId("stage-caption")).toHaveText("<Button>");
  });

  test("re-renders with the changed props on the root component and writes them in the caption", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    // The showcase's small outline button, to compare the single instance with.
    const outline = frame(page).getByRole("button", { name: "Outline", exact: true });
    const small = frame(page).getByRole("button", { name: "Small", exact: true });
    await expect(outline).toBeVisible();
    const look = (locator: typeof outline) =>
      locator.evaluate((element) => {
        const style = getComputedStyle(element);
        return { background: style.backgroundColor, border: style.borderTopWidth };
      });
    const height = async (locator: typeof outline) => (await locator.boundingBox())?.height;
    const target = await look(outline);
    const smallHeight = await height(small);
    const group = props(page);
    await group.getByRole("combobox", { name: "Variant" }).click();
    await page.getByRole("option", { name: "Outline" }).click();
    await group
      .getByRole("radiogroup", { name: "Size" })
      .getByRole("radio", { name: "sm" })
      .click();
    await expect(page.getByTestId("stage-caption")).toHaveText(
      '<Button variant="outline" size="sm">',
    );
    await expect(preview(page)).toHaveAttribute("src", /p\.variant=outline&p\.size=sm/);
    // The stage now holds the root Button alone, "Default", drawn small and outlined.
    await expect(frame(page).locator("main[data-ready] [data-single-instance]")).toBeAttached();
    const root = frame(page).getByRole("button", { name: "Default", exact: true });
    await expect.poll(() => look(root)).toEqual(target);
    await expect.poll(() => height(root)).toBe(smallHeight);
    // Props are never stored.
    const stored = await page.evaluate(() => localStorage.getItem("kolam-docs-preview") ?? "");
    expect(stored).not.toContain("variant");
  });

  test("leaves the Props group out where no prop can be set", async ({ page }) => {
    await page.goto("/docs/components/kbd");
    await expect(rail(page).getByRole("group", { name: "Preview" })).toBeVisible();
    await expect(props(page)).toHaveCount(0);
    await expect(page.getByTestId("stage-caption")).toHaveCount(0);
  });

  test("keeps Field's hand-written controls over generated ones", async ({ page }) => {
    await page.goto("/docs/components/field");
    await expect(props(page).getByRole("radiogroup", { name: "Label" })).toBeVisible();
    await expect(page.getByTestId("stage-caption")).toHaveText(
      '<Field label="Email" description="…">',
    );
  });

  test("offers Field's options beside a form control's own props, writing each on its own element", async ({
    page,
  }) => {
    await page.goto("/docs/components/input");
    const group = props(page);
    await expect(group.getByRole("radiogroup", { name: "Label" }).getByRole("radio")).toHaveText([
      "Above",
      "Floating",
      "Side",
    ]);
    await expect(group.getByRole("switch", { name: "Required" })).toBeVisible();
    await expect(group.getByRole("switch", { name: "Description" })).toBeChecked();
    await expect(group.getByRole("switch", { name: "Error" })).toBeVisible();
    await expect(group.getByRole("radiogroup", { name: "Size" })).toBeVisible();
    await group
      .getByRole("radiogroup", { name: "Label" })
      .getByRole("radio", { name: "Floating" })
      .click();
    await group
      .getByRole("radiogroup", { name: "Size" })
      .getByRole("radio", { name: "lg" })
      .click();
    await expect(page.getByTestId("stage-caption")).toHaveText(
      '<Field label="Email" labelPlacement="floating" description="…"> <Input size="lg">',
    );
    await expect(preview(page)).toHaveAttribute("src", /p\.labelPlacement=floating&p\.size=lg/);
    await expect(frame(page).locator("main[data-ready]")).toBeAttached();
    const field = frame(page).locator("[data-slot=field]").first();
    await expect(field).toHaveAttribute("data-label-placement", "floating");
    // lg is 44 px, and a floating label makes it 1rem taller.
    await expect
      .poll(async () => (await field.getByRole("textbox").boundingBox())?.height)
      .toBe(60);
  });

  test("hides the rail in the Code tab, gives the code the full width and puts Base UI · Radix, labelled Primitives, in its header", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.getByTestId("customise-rail")).toHaveCount(0);
    const section = await page.locator("#preview").boundingBox();
    const code = await page.getByTestId("example-source").boundingBox();
    expect(Math.abs((code?.width ?? 0) - (section?.width ?? 0))).toBeLessThan(4);
    const header = page.getByTestId("code-header");
    const primitives = header.getByRole("radiogroup", { name: "Primitives" });
    // A visible "Primitives" label stands just before the switch and names it.
    const label = header.getByTestId("code-primitives-label");
    await expect(label).toBeVisible();
    await expect(label).toHaveText("Primitives");
    await expect(primitives).toHaveAttribute(
      "aria-labelledby",
      (await label.getAttribute("id")) ?? "",
    );
    const labelBox = await label.boundingBox();
    const switchBox = await primitives.boundingBox();
    expect((labelBox?.x ?? 0) + (labelBox?.width ?? 0)).toBeLessThanOrEqual(switchBox?.x ?? 0);
    expect(
      Math.abs(
        (labelBox?.y ?? 0) +
          (labelBox?.height ?? 0) / 2 -
          ((switchBox?.y ?? 0) + (switchBox?.height ?? 0) / 2),
      ),
    ).toBeLessThan(3);
    await primitives.getByRole("radio", { name: "Radix" }).click();
    await expect(page.getByTestId("example-source")).toContainText("export function ButtonDemo()");
    const stored = await page.evaluate(() => localStorage.getItem("kolam-docs-preview"));
    expect(JSON.parse(stored ?? "{}").primitives).toBe("radix");
    await page.getByRole("tab", { name: "Preview" }).click();
    await expect(page.getByTestId("customise-rail")).toBeVisible();
    await expect(preview(page)).toHaveAttribute("src", /primitives=radix/);
  });

  test("disables Radix in the code header of a Base UI-only component and says so", async ({
    page,
  }) => {
    await page.goto("/docs/components/combobox");
    await page.getByRole("tab", { name: "Code" }).click();
    const header = page.getByTestId("code-header");
    await expect(header.getByRole("radio", { name: "Radix" })).toBeDisabled();
    await expect(header).toContainText("Base UI only");
  });

  test("folds the rail to a 40 px strip at the right edge, widens the stage and remembers it", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    const hide = page.getByRole("button", { name: "Hide customise panel" });
    await expect(hide).toHaveAttribute("aria-expanded", "true");
    const before = await preview(page).boundingBox();
    await hide.click();
    const show = page.getByRole("button", { name: "Show customise panel" });
    await expect(show).toHaveAttribute("aria-expanded", "false");
    await expect(rail(page)).toBeHidden();
    const strip = await page.getByTestId("customise-rail").boundingBox();
    const section = await page.locator("#preview").boundingBox();
    expect(Math.round(strip?.width ?? 0)).toBe(40);
    expect(
      Math.abs((strip?.x ?? 0) + (strip?.width ?? 0) - ((section?.x ?? 0) + (section?.width ?? 0))),
    ).toBeLessThan(2);
    const after = await preview(page).boundingBox();
    expect((after?.width ?? 0) - (before?.width ?? 0)).toBeGreaterThan(200);
    const stored = await page.evaluate(() => localStorage.getItem("kolam-docs-preview"));
    expect(JSON.parse(stored ?? "{}").rail).toBe("closed");
    await page.goto("/docs/components/dialog");
    await expect(page.getByRole("button", { name: "Show customise panel" })).toBeVisible();
    await page.getByRole("button", { name: "Show customise panel" }).click();
    await expect(rail(page)).toBeVisible();
    const reopened = await page.evaluate(() => localStorage.getItem("kolam-docs-preview"));
    expect(JSON.parse(reopened ?? "{}").rail).toBe("open");
  });

  test("starts All variants with the rail folded and no Props group, unless the reader opened it there", async ({
    page,
  }) => {
    await page.goto("/docs/components/button?example=all-variants");
    await expect(page.getByRole("button", { name: "Show customise panel" })).toBeVisible();
    await expect(rail(page)).toBeHidden();
    await page.getByRole("button", { name: "Show customise panel" }).click();
    await expect(rail(page)).toBeVisible();
    await expect(props(page)).toHaveCount(0);
    // The stored choice for other examples stays open.
    const stored = await page.evaluate(() => localStorage.getItem("kolam-docs-preview") ?? "{}");
    expect(JSON.parse(stored).rail ?? "open").toBe("open");
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "Default" }).click();
    await expect(props(page)).toBeVisible();
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "All variants" }).click();
    // Opened on this example before, it stays open.
    await expect(rail(page)).toBeVisible();
  });

  test("lays the states sheet out by the stage's width, never squeezing a panel", async ({
    page,
  }) => {
    await page.goto("/docs/components/button?example=all-variants");
    const panels = frame(page).locator("[data-states-sheet] > .grid > section");
    await expect(panels.first()).toBeVisible();
    // The Button sheet is drawn two panels across a 48rem grid; the stage is narrower, so the
    // panels stack in one column at the stage's width.
    const boxes = await panels.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect()),
    );
    expect(new Set(boxes.map((box) => Math.round(box.left))).size).toBe(1);
    for (const box of boxes) expect(box.width).toBeGreaterThanOrEqual(376);
  });
});

test.describe("US-CMP-42 One instance when props change, every prop adjustable (D-204)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const rail = (page: Page) => page.getByTestId("customise-panel");
  const props = (page: Page) => rail(page).getByRole("group", { name: "Props" });
  const showAll = (page: Page) => page.getByRole("button", { name: "Show all examples" });
  const single = (page: Page) => frame(page).locator("main[data-ready] [data-single-instance]");

  test("swaps the stage to one instance on a change, and Show all examples brings the showcase back", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await expect(frame(page).locator("main[data-ready]")).toBeAttached();
    expect(await frame(page).getByRole("button").count()).toBeGreaterThan(10);
    await expect(showAll(page)).toHaveCount(0);
    await props(page).getByRole("switch", { name: "Loading" }).click();
    await expect(single(page)).toBeAttached();
    await expect(frame(page).getByRole("button")).toHaveCount(1);
    await expect(frame(page).getByRole("button")).toHaveAttribute("aria-busy", "true");
    await expect(page.getByTestId("stage-caption")).toHaveText("<Button loading>");
    await showAll(page).click();
    await expect(preview(page)).toHaveAttribute("src", "/preview/button");
    await expect(frame(page).locator("main[data-ready]")).toBeAttached();
    await expect(single(page)).toHaveCount(0);
    await expect.poll(() => frame(page).getByRole("button").count()).toBeGreaterThan(10);
    await expect(props(page).getByRole("switch", { name: "Loading" })).not.toBeChecked();
    await expect(showAll(page)).toHaveCount(0);
  });

  test("returns to the showcase with Reset, or on picking another example", async ({ page }) => {
    await page.goto("/docs/components/badge");
    await props(page).getByRole("switch", { name: "Dot" }).click();
    await expect(single(page)).toBeAttached();
    await rail(page).getByRole("button", { name: "Reset" }).click();
    await expect(preview(page)).toHaveAttribute("src", "/preview/badge");
    await expect(frame(page).locator("main[data-ready]")).toBeAttached();
    await expect(single(page)).toHaveCount(0);
    await props(page).getByRole("switch", { name: "Dot" }).click();
    await expect(single(page)).toBeAttached();
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "All variants" }).click();
    await expect(preview(page)).toHaveAttribute("src", /example=all-variants/);
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "Default" }).click();
    await expect(preview(page)).toHaveAttribute("src", "/preview/badge");
    await expect(frame(page).locator("main[data-ready]")).toBeAttached();
    await expect(single(page)).toHaveCount(0);
    await expect(showAll(page)).toHaveCount(0);
  });

  test("shows the Field-wrapped control alone for a form control", async ({ page }) => {
    await page.goto("/docs/components/input");
    await props(page)
      .getByRole("radiogroup", { name: "Label" })
      .getByRole("radio", { name: "Floating" })
      .click();
    await expect(single(page)).toBeAttached();
    await expect(single(page).locator("[data-slot=field]")).toHaveCount(1);
    await expect(frame(page).getByRole("textbox")).toHaveCount(1);
    await expect(single(page).getByRole("textbox", { name: "Email" })).toBeVisible();
    await expect(
      single(page).locator('[data-slot=field][data-label-placement="floating"]'),
    ).toBeVisible();
  });

  test("keeps showing a default example that is already one instance, with no Show all examples", async ({
    page,
  }) => {
    await page.goto("/docs/components/code-block");
    await props(page).getByRole("switch", { name: "Wrap" }).click();
    await expect(preview(page)).toHaveAttribute("src", /p\.wrap=true/);
    await expect(frame(page).locator("main[data-ready]")).toBeAttached();
    await expect(single(page)).toHaveCount(0);
    await expect(showAll(page)).toHaveCount(0);
  });

  test("offers Button Variant, Size, Loading, Start icon, End icon and Label, and names what it can't adjust", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    const group = props(page);
    await expect(group.getByRole("combobox", { name: "Variant" })).toBeVisible();
    await expect(group.getByRole("radiogroup", { name: "Size" })).toBeVisible();
    await expect(group.getByRole("switch", { name: "Loading" })).toBeVisible();
    await expect(group.getByRole("combobox", { name: "Start icon" })).toHaveText("None");
    await expect(group.getByRole("combobox", { name: "End icon" })).toHaveText("None");
    await expect(group.getByRole("textbox", { name: "Label" })).toHaveValue("Default");
    await expect(group.getByTestId("not-adjustable")).toHaveText(
      "Not adjustable here: render, asChild, onClick",
    );
  });

  test("sets an icon slot from the icon select", async ({ page }) => {
    await page.goto("/docs/components/button");
    await props(page).getByRole("combobox", { name: "Start icon" }).click();
    await expect(page.getByRole("option")).toHaveText([
      "None",
      "Arrow right",
      "Plus",
      "Download",
      "Check",
      "Search",
    ]);
    await page.getByRole("option", { name: "Plus" }).click();
    await expect(preview(page)).toHaveAttribute("src", /p\.startIcon=plus/);
    await expect(page.getByTestId("stage-caption")).toHaveText("<Button startIcon={<PlusIcon />}>");
    await expect(single(page).getByRole("button", { name: "Default" }).locator("svg")).toHaveCount(
      1,
    );
  });

  test("sets text from a text field, starting at the example's own text", async ({ page }) => {
    await page.goto("/docs/components/button");
    const label = props(page).getByRole("textbox", { name: "Label" });
    await label.fill("Save changes");
    await expect(page.getByTestId("stage-caption")).toHaveText("<Button>Save changes</Button>");
    await expect(preview(page)).toHaveAttribute("src", /p\.children=Save\+changes/);
    await expect(single(page).getByRole("button", { name: "Save changes" })).toBeVisible();
  });

  test("sets a number from a number field, kept to its documented range", async ({ page }) => {
    await page.goto("/docs/components/progress");
    const value = props(page).getByRole("textbox", { name: "Value" });
    await expect(value).toHaveValue("64");
    await value.fill("30");
    await value.press("Tab");
    await expect(page.getByTestId("stage-caption")).toHaveText("<Progress value={30}>");
    await expect(single(page).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "30");
    await value.fill("500");
    await value.press("Tab");
    await expect(value).toHaveValue("100");
  });

  test("ignores props the preview route can't take: markup stays text, numbers stay in range", async ({
    page,
  }) => {
    await page.goto(
      "/preview/button?p.children=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E&p.startIcon=__proto__",
    );
    await expect(page.locator("main[data-ready] [data-single-instance]")).toBeAttached();
    await expect(page.getByRole("button")).toHaveText("<img src=x onerror=alert(1)>");
    await expect(page.locator("main img")).toHaveCount(0);
    await expect(page.getByRole("button").locator("svg")).toHaveCount(0);
    await page.goto("/preview/progress?p.value=500");
    await expect(page.locator("main[data-ready]")).toBeAttached();
    // Out of range, so nothing changed: the showcase, not one instance.
    await expect(page.locator("[data-single-instance]")).toHaveCount(0);
  });

  test("names the props no control can set under the Props group", async ({ page }) => {
    await page.goto("/docs/components/switch");
    const named = props(page).getByTestId("not-adjustable");
    await expect(named).toContainText("Not adjustable here:");
    for (const prop of ["checked", "defaultChecked", "onCheckedChange", "name", "value"]) {
      await expect(named.getByText(prop, { exact: true })).toBeVisible();
    }
  });
});

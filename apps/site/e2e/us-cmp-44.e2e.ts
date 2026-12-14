import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const customise = (page: Page) => page.getByTestId("customise-button");
const sheet = (page: Page) => page.getByRole("dialog", { name: "Customise" });
const sheetTab = (page: Page, name: "Style" | "Props") =>
  sheet(page).getByRole("tablist", { name: "Customise" }).getByRole("tab", { name });
const frame = (page: Page) => page.frameLocator('[data-testid="component-preview"]');
const ready = (page: Page) => frame(page).locator("main[data-ready]");
/** How much of the sheet shows above the bottom of the 844 px screen. */
const shown = async (page: Page) => {
  const box = await sheet(page).boundingBox();
  return box ? Math.round(844 - box.y) : 0;
};
/** Waits for the sheet to finish sliding. */
const settled = (page: Page) =>
  page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
/** Drags from the middle of an element by `dy` pixels, in small steps, then lets go. */
async function drag(page: Page, target: { x: number; y: number }, dy: number) {
  await page.mouse.move(target.x, target.y);
  await page.mouse.down();
  for (let step = 1; step <= 10; step++)
    await page.mouse.move(target.x, target.y + (dy * step) / 10);
  // A pause before letting go, so it settles by position rather than as a flick.
  await page.waitForTimeout(150);
  await page.mouse.up();
}
async function openSheet(page: Page, path: string) {
  await page.goto(path);
  await expect(ready(page)).toBeAttached();
  await customise(page).click();
  await expect(sheet(page)).toBeVisible();
  await expect.poll(() => shown(page)).toBe(380);
}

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

test.describe("US-CMP-44 The phone Customise sheet (D-212)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("shows a Customise button between the example select and More, with no rail under the stage", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    const button = customise(page);
    await expect(button).toBeVisible();
    await expect(button).toHaveAccessibleName("Customise");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button.locator("svg")).toHaveCount(1);
    const select = await page.getByRole("combobox", { name: "Example" }).boundingBox();
    const box = await button.boundingBox();
    const more = await page.getByRole("button", { name: "More", exact: true }).boundingBox();
    if (!select || !box || !more) throw new Error("the toolbar didn't render");
    expect(box.x).toBeGreaterThan(select.x + select.width - 1);
    expect(more.x).toBeGreaterThan(box.x + box.width - 1);
    expect(Math.abs(box.y - more.y)).toBeLessThan(2);
    await expect(page.getByTestId("customise-panel")).toHaveCount(0);
    await expect(page.getByTestId("customise-rail")).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Theme" })).toBeHidden();
    const stage = await page.getByTestId("preview-stage").boundingBox();
    expect(Math.round(stage?.height ?? 0)).toBe(448);
    // The button counts the changed props.
    await button.click();
    await sheetTab(page, "Props").click();
    await sheet(page).getByRole("switch", { name: "Required" }).click();
    await expect(page.getByTestId("customise-count")).toHaveText(", 1 changed");
    await expect(button).toHaveAccessibleName(/^Customise ?, 1 changed$/);
    // The Code tab has nothing to customise.
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(button).toBeHidden();
  });

  test("opens a non-modal sheet at 45 % with Style and Props, Reset and Close, the stage under the header and focus on the tab", async ({
    page,
  }) => {
    await openSheet(page, "/docs/components/field");
    await expect(customise(page)).toHaveAttribute("aria-expanded", "true");
    await expect(customise(page)).toHaveAttribute(
      "aria-controls",
      (await sheet(page).getAttribute("id")) ?? "",
    );
    await expect(sheet(page)).not.toHaveAttribute("aria-modal", "true");
    await expect(page.locator("[data-slot=drawer-backdrop]")).toHaveCount(0);
    await expect(
      sheet(page).getByRole("tablist", { name: "Customise" }).getByRole("tab"),
    ).toHaveText(["Style", "Props"]);
    await expect(sheetTab(page, "Style")).toBeFocused();
    await expect(sheet(page).getByRole("button", { name: "Reset" })).toBeVisible();
    await expect(sheet(page).getByRole("button", { name: "Close customise panel" })).toBeVisible();
    await expect(sheet(page).getByRole("combobox", { name: "Theme" })).toBeVisible();
    await expect(sheet(page).getByRole("group", { name: "Look" })).toBeVisible();
    await expect(sheet(page).getByRole("group", { name: "Mode" })).toBeVisible();
    await expect(sheet(page).getByRole("radiogroup", { name: "Primitives" })).toBeVisible();
    await expect(sheet(page).getByRole("radiogroup", { name: "Device" })).toHaveCount(0);
    // The stage sits just under the 64 px header and fills the gap down to the sheet.
    await settled(page);
    await expect
      .poll(async () => Math.round((await page.getByTestId("preview-stage").boundingBox())?.y ?? 0))
      .toBe(64);
    const stage = await page.getByTestId("preview-stage").boundingBox();
    expect(Math.round(stage?.height ?? 0)).toBe(844 - 64 - 380);
    // The page has room below, as tall as the sheet.
    expect(await page.evaluate(() => document.body.style.paddingBottom)).toBe("380px");
    // A Style change shows on the stage above.
    await sheet(page).getByRole("button", { name: "Glass" }).click();
    await expect(frame(page).locator('main[data-look="glass"][data-ready]')).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });

  test("keeps the stage usable with the sheet open, overlays included", async ({ page }) => {
    await openSheet(page, "/docs/components/dialog");
    await frame(page).getByRole("button", { name: "Rename project" }).click();
    await expect(frame(page).getByRole("dialog", { name: "Rename project" })).toBeVisible();
    await frame(page).getByRole("textbox", { name: "Name" }).fill("Kolam");
    await frame(page).getByRole("button", { name: "Save" }).click();
    await expect(frame(page).getByTestId("project-name")).toHaveText("Kolam");
    await expect(sheet(page)).toBeVisible();
    await expect(customise(page)).toHaveAttribute("aria-expanded", "true");
  });

  test("updates the stage in place as a prop changes, with the caption in view and the sheet at its height", async ({
    page,
  }) => {
    await openSheet(page, "/docs/components/button");
    await sheetTab(page, "Props").click();
    await expect(frame(page).locator("main[data-ready] [data-single-instance]")).toBeAttached();
    const loads = await page.getByTestId("component-preview").getAttribute("data-loads");
    await sheet(page)
      .getByRole("radiogroup", { name: "Size" })
      .getByRole("radio", { name: "sm" })
      .click();
    // Typing in a text prop, as with the keyboard up, leaves the sheet where it is.
    await sheet(page).getByRole("textbox", { name: "Label" }).fill("Save");
    const caption = page.getByTestId("stage-caption");
    await expect(caption).toContainText('size="sm"');
    await expect(caption).toContainText("Save");
    await expect(frame(page).locator("[data-single-instance]")).toContainText("Save");
    expect(await page.getByTestId("component-preview").getAttribute("data-loads")).toBe(loads);
    expect(await shown(page)).toBe(380);
    const box = await caption.boundingBox();
    const top = (await sheet(page).boundingBox())?.y ?? 0;
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(top);
    expect(box?.y ?? 0).toBeGreaterThanOrEqual(64);
    await expect(sheetTab(page, "Props")).toContainText("2");
  });

  test("goes to 85 % when its handle is tapped or dragged up, and back", async ({ page }) => {
    await openSheet(page, "/docs/components/button");
    await sheet(page).getByRole("button", { name: "Expand customise panel" }).click();
    await expect.poll(() => shown(page)).toBe(717);
    await expect(page.evaluate(() => document.body.style.paddingBottom)).resolves.toBe("717px");
    await sheet(page).getByRole("button", { name: "Shrink customise panel" }).click();
    await expect.poll(() => shown(page)).toBe(380);
    await settled(page);
    // Dragging the handle up past the half point.
    const handle = await sheet(page).locator("[data-slot=drawer-handle]").boundingBox();
    if (!handle) throw new Error("no handle");
    await drag(page, { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }, -300);
    await expect.poll(() => shown(page)).toBe(717);
    await settled(page);
    // The empty part of the header drags it too.
    const header = await sheet(page).locator("[data-slot=drawer-header]").boundingBox();
    const reset = await sheet(page).getByRole("button", { name: "Reset" }).boundingBox();
    if (!header || !reset) throw new Error("no header");
    await drag(page, { x: reset.x - 24, y: header.y + header.height / 2 }, 300);
    await expect.poll(() => shown(page)).toBe(380);
    await expect(sheet(page)).toBeVisible();
  });

  for (const route of ["close button", "Esc", "Customise again", "drag down"] as const) {
    test(`closes with the ${route} and gives focus back to the Customise button`, async ({
      page,
    }) => {
      await openSheet(page, "/docs/components/button");
      await settled(page);
      if (route === "close button")
        await sheet(page).getByRole("button", { name: "Close customise panel" }).click();
      else if (route === "Esc") await page.keyboard.press("Escape");
      else if (route === "Customise again") await customise(page).click();
      else {
        const handle = await sheet(page).locator("[data-slot=drawer-handle]").boundingBox();
        if (!handle) throw new Error("no handle");
        await drag(page, { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }, 300);
      }
      await expect(sheet(page)).toHaveCount(0);
      await expect(customise(page)).toBeFocused();
      await expect(customise(page)).toHaveAttribute("aria-expanded", "false");
      expect(await page.evaluate(() => document.body.style.paddingBottom)).toBe("");
      const stage = await page.getByTestId("preview-stage").boundingBox();
      expect(Math.round(stage?.height ?? 0)).toBe(448);
    });
  }

  test("closes when the reader switches to Code, and stays closed back on Preview", async ({
    page,
  }) => {
    await openSheet(page, "/docs/components/button");
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId("example-source")).toBeVisible();
    await page.getByRole("tab", { name: "Preview" }).click();
    await expect(customise(page)).toHaveAttribute("aria-expanded", "false");
    await expect(sheet(page)).toHaveCount(0);
  });

  test("stays open when the reader taps the stage, scrolls past the preview or picks another example", async ({
    page,
  }) => {
    await openSheet(page, "/docs/components/button");
    await page.getByTestId("preview-stage").click({ position: { x: 8, y: 8 } });
    await page.mouse.wheel(0, 3000);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    await expect(sheet(page)).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await sheetTab(page, "Props").click();
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option").nth(1).click();
    await expect(page).toHaveURL(/\?example=/);
    await expect(sheet(page)).toBeVisible();
    // Another example shows as written, on Style.
    await expect(sheetTab(page, "Style")).toHaveAttribute("aria-selected", "true");
  });

  test("returns Tab from the sheet's last control to the Customise button, then on to More", async ({
    page,
  }) => {
    await openSheet(page, "/docs/components/button");
    const last = sheet(page).getByRole("radiogroup", { name: "Primitives" }).getByRole("radio", {
      checked: true,
    });
    await last.focus();
    await page.keyboard.press("Tab");
    await expect(customise(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "More", exact: true })).toBeFocused();
    await expect(sheet(page)).toBeVisible();
  });

  test("never stores the open sheet: a reload starts closed", async ({ page }) => {
    await openSheet(page, "/docs/components/button");
    await sheetTab(page, "Props").click();
    const stored = JSON.parse(
      (await page.evaluate(() => localStorage.getItem("kolam-docs-preview"))) ?? "{}",
    );
    expect(stored.railTab).toBe("props");
    // Only the preview choices are kept; nothing says the sheet was open.
    const keys = ["theme", "mode", "primitives", "look", "rail", "device", "zoom", "railTab"];
    for (const key of Object.keys(stored)) expect(keys).toContain(key);
    await page.reload();
    await expect(ready(page)).toBeAttached();
    await expect(customise(page)).toHaveAttribute("aria-expanded", "false");
    await expect(sheet(page)).toHaveCount(0);
  });

  test("shows the rail open on the same tab when the screen turns 640 px or wider", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("kolam-docs-preview", JSON.stringify({ rail: "closed" })),
    );
    await openSheet(page, "/docs/components/button");
    await sheetTab(page, "Props").click();
    await page.setViewportSize({ width: 1024, height: 844 });
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId("customise-rail")).toHaveAttribute("data-rail", "open");
    await expect(
      page
        .getByTestId("customise-panel")
        .getByRole("tablist", { name: "Customise" })
        .getByRole("tab", { name: "Props" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(await page.evaluate(() => document.body.style.paddingBottom)).toBe("");
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`has no axe violations with the sheet open · ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openSheet(page, "/docs/components/button");
      await settled(page);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await sheetTab(page, "Props").click();
      await sheet(page).getByRole("textbox", { name: "Label" }).fill("Save");
      await sheet(page).getByRole("button", { name: "Expand customise panel" }).click();
      await settled(page);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
});

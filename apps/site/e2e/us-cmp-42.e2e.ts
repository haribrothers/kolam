import { expect, type Page, test } from "@playwright/test";

const preview = (page: Page) => page.getByTestId("component-preview");
const frame = (page: Page) => page.frameLocator('[data-testid="component-preview"]');
const ready = (page: Page) => frame(page).locator("main[data-ready]");
const rail = (page: Page) => page.getByTestId("customise-panel");
const railTab = (page: Page, name: "Style" | "Props") =>
  rail(page).getByRole("tablist", { name: "Customise" }).getByRole("tab", { name });
/** The open tab's panel: the other one is hidden. */
const panel = (page: Page) => rail(page).getByRole("tabpanel");
const single = (page: Page) => frame(page).locator("main[data-ready] [data-single-instance]");
const stored = async (page: Page) =>
  JSON.parse((await page.evaluate(() => localStorage.getItem("kolam-docs-preview"))) ?? "{}");

/**
 * The frame's own marks, read before an in-place change: how many times it loaded, its src and a
 * flag set on its window, which a reload would lose.
 */
async function markFrame(page: Page) {
  await expect(ready(page)).toBeAttached();
  await preview(page).evaluate((element: HTMLIFrameElement) => {
    (element.contentWindow as unknown as { kept?: boolean }).kept = true;
  });
  return {
    loads: await preview(page).getAttribute("data-loads"),
    src: await preview(page).getAttribute("src"),
  };
}

/** The frame was neither reloaded nor replaced since `markFrame`. */
async function expectSameFrame(page: Page, mark: { loads: string | null; src: string | null }) {
  await expect(page.getByTestId("component-preview-next")).toHaveCount(0);
  expect(await preview(page).getAttribute("data-loads")).toBe(mark.loads);
  expect(await preview(page).getAttribute("src")).toBe(mark.src);
  expect(
    await preview(page).evaluate(
      (element: HTMLIFrameElement) =>
        (element.contentWindow as unknown as { kept?: boolean }).kept === true,
    ),
  ).toBe(true);
}

test.describe("US-CMP-42 Preview a component in any theme, mode and device", () => {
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
    expect((await stored(page)).primitives).toBe("radix");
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

  test("updates the preview to another theme in place: no reload, never blank (D-211)", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    const mark = await markFrame(page);
    await page.getByRole("combobox", { name: "Theme" }).click();
    await page.getByRole("option", { name: "Turmeric" }).click();
    await expect(frame(page).locator('main[data-theme="turmeric"][data-ready]')).toBeAttached();
    await expect(frame(page).locator('html[data-theme="turmeric"]')).toBeAttached();
    // The theme's own tokens came with the frame, so the accent really changed.
    const accent = await frame(page)
      .locator("main")
      .evaluate((element) => getComputedStyle(element).getPropertyValue("--accent").trim());
    expect(accent).not.toBe("");
    await expectSameFrame(page, mark);
  });

  test("switches the preview to dark mode in place with the Mode control (D-211)", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    const mode = page.getByRole("group", { name: "Mode" });
    const dark = mode.getByRole("button", { name: "Dark" });
    await expect(mode.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(dark).toHaveAttribute("aria-pressed", "false");
    const mark = await markFrame(page);
    await dark.click();
    await expect(dark).toHaveAttribute("aria-pressed", "true");
    await expect(frame(page).locator('main[data-mode="dark"][data-ready]')).toBeAttached();
    await expectSameFrame(page, mark);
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
    // A new page's frame loads with the stored choices in its URL.
    await expect(preview(page)).toHaveAttribute("src", /theme=peacock&mode=dark/);
  });

  test("hides Open in v0 until v0 accepts a Kolam item URL", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await expect(page.getByRole("button", { name: "Copy prompt" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open in v0" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Open in v0" })).toHaveCount(0);
  });
});

test.describe("US-CMP-42 Devices: Desktop, Tablet and Phone, with Fit and 100% (D-211)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const device = (page: Page) => page.getByRole("radiogroup", { name: "Device" });

  test("offers Desktop, Tablet and Phone, each with an icon and a label, Desktop first", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    const radios = device(page).getByRole("radio");
    await expect(radios).toHaveText(["Desktop", "Tablet", "Phone"]);
    for (const radio of await radios.all()) await expect(radio.locator("svg")).toHaveCount(1);
    await expect(device(page).getByRole("radio", { name: "Desktop" })).toBeChecked();
    await expect(page.getByTestId("device-width")).toHaveText("Full width");
    // Desktop: the frame takes the stage's whole width.
    const stage = await page.getByTestId("preview-stage").boundingBox();
    const box = await preview(page).boundingBox();
    expect(Math.abs((box?.width ?? 0) - (stage?.width ?? 0))).toBeLessThan(2);
  });

  test("draws Phone 390 × 844 in a phone frame scaled to fit, with the Dialog as a bottom drawer, without a reload", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog?example=with-a-form");
    const mark = await markFrame(page);
    await device(page).getByRole("radio", { name: "Phone" }).click();
    await expect(device(page).getByRole("radio", { name: "Phone" })).toBeChecked();
    await expect(page.getByTestId("device-width")).toHaveText("390 px");
    await expect(page.getByTestId("device-name")).toHaveText("Phone · 390 × 844");
    await expect(page.locator("[data-device-frame=phone]")).toBeVisible();
    // The frame's own width is 390, so the component's media queries see a phone.
    await expect
      .poll(() => preview(page).evaluate((element) => (element as HTMLIFrameElement).clientWidth))
      .toBe(390);
    await expect
      .poll(() => preview(page).evaluate((element) => (element as HTMLIFrameElement).clientHeight))
      .toBe(844);
    // Fit scales the whole phone into the stage.
    const zoom = page.getByRole("radiogroup", { name: "Zoom" });
    await expect(zoom.getByRole("radio", { name: /^Fit \d+%$/ })).toBeChecked();
    const stage = await page.getByTestId("preview-stage").boundingBox();
    const phone = await page.locator("[data-device-frame=phone]").boundingBox();
    expect(phone?.height ?? 0).toBeLessThanOrEqual(stage?.height ?? 0);
    expect(phone?.width ?? 0).toBeLessThan(390);
    const drawer = frame(page).locator('[data-slot="drawer-content"]');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("heading", { name: "Edit profile" })).toBeVisible();
    await expectSameFrame(page, mark);
  });

  test("shows the device at true size with 100%, the stage scrolling round it", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await device(page).getByRole("radio", { name: "Phone" }).click();
    const zoom = page.getByRole("radiogroup", { name: "Zoom" });
    await zoom.getByRole("radio", { name: "100%" }).click();
    await expect(zoom.getByRole("radio", { name: "100%" })).toBeChecked();
    await expect
      .poll(async () =>
        Math.round((await page.locator("[data-device-frame=phone]").boundingBox())?.width ?? 0),
      )
      .toBe(414);
    const scroller = page.getByTestId("device-scroller");
    expect(await scroller.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
      true,
    );
  });

  test("draws Tablet 768 wide in a lighter 768 × 1024 frame", async ({ page }) => {
    await page.goto("/docs/components/button");
    await device(page).getByRole("radio", { name: "Tablet" }).click();
    await expect(page.getByTestId("device-width")).toHaveText("768 px");
    await expect(page.getByTestId("device-name")).toHaveText("Tablet · 768 × 1024");
    await expect(page.locator("[data-device-frame=tablet]")).toBeVisible();
    await expect
      .poll(() => preview(page).evaluate((element) => (element as HTMLIFrameElement).clientWidth))
      .toBe(768);
  });

  test("remembers the device, the zoom and the rail tab on the next page; All variants shows Desktop", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await device(page).getByRole("radio", { name: "Phone" }).click();
    await page
      .getByRole("radiogroup", { name: "Zoom" })
      .getByRole("radio", { name: "100%" })
      .click();
    await railTab(page, "Props").click();
    expect(await stored(page)).toMatchObject({ device: "phone", zoom: "100", railTab: "props" });
    await page.goto("/docs/components/badge");
    await expect(railTab(page, "Props")).toHaveAttribute("aria-selected", "true");
    await expect(single(page)).toBeAttached();
    await expect(page.locator("[data-device-frame=phone]")).toBeVisible();
    await expect(
      page.getByRole("radiogroup", { name: "Zoom" }).getByRole("radio", { name: "100%" }),
    ).toBeChecked();
    await page.goto("/docs/components/badge?example=all-variants");
    await page.getByRole("button", { name: "Show customise panel" }).click();
    await railTab(page, "Style").click();
    await expect(page.locator("[data-device-frame]")).toHaveCount(0);
    await expect(device(page).getByRole("radio", { name: "Desktop" })).toBeChecked();
  });
});

test.describe("US-CMP-42 The preview block, the Customise rail and looks (D-200, D-211)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("is 560 px high with a 17rem rail of Style and Props tabs, a Reset, and pill Preview / Code tabs with icons", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    const layout = await page.getByTestId("preview-layout").boundingBox();
    expect(Math.round(layout?.height ?? 0)).toBe(560);
    const box = await rail(page).boundingBox();
    expect(Math.round(box?.width ?? 0)).toBe(272);
    const stage = await page.getByTestId("preview-stage").boundingBox();
    expect(box?.x ?? 0).toBeGreaterThanOrEqual((stage?.x ?? 0) + (stage?.width ?? 0) - 1);
    await expect(rail(page).getByRole("heading", { name: "Customise", level: 2 })).toBeAttached();
    await expect(
      rail(page).getByRole("tablist", { name: "Customise" }).getByRole("tab"),
    ).toHaveText(["Style", "Props"]);
    await expect(railTab(page, "Style")).toHaveAttribute("aria-selected", "true");
    for (const name of ["Theme", "Look", "Mode", "Device", "Primitives"]) {
      await expect(panel(page).getByText(name, { exact: true }).first()).toBeVisible();
    }
    await expect(rail(page).getByRole("button", { name: "Reset" })).toHaveCount(1);
    // The bar: small pill tabs with an eye and angle brackets, the example select, the copies.
    const tabs = page.getByRole("tablist", { name: "Preview or code" });
    for (const name of ["Preview", "Code"]) {
      const tab = tabs.getByRole("tab", { name });
      await expect(tab.locator("svg")).toHaveCount(1);
      expect(Math.round((await tab.boundingBox())?.height ?? 0)).toBe(32);
    }
    await expect(page.getByRole("combobox", { name: "Example" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy prompt" })).toBeVisible();
  });

  test("scrolls the stage and the rail each on its own, the rail's head staying put", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await railTab(page, "Props").click();
    const scroll = page.getByTestId("rail-scroll");
    await expect
      .poll(() => scroll.evaluate((element) => element.scrollHeight > element.clientHeight))
      .toBe(true);
    const layout = await page.getByTestId("preview-layout").boundingBox();
    const tabsBefore = await railTab(page, "Props").boundingBox();
    const pageScroll = await page.evaluate(() => window.scrollY);
    await scroll.evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect.poll(() => scroll.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    // The page and the block don't move, and the tabs stay at the top of the rail.
    expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll);
    expect((await page.getByTestId("preview-layout").boundingBox())?.height).toBe(layout?.height);
    expect((await railTab(page, "Props").boundingBox())?.y).toBe(tabsBefore?.y);
    // The stage scrolls inside the frame: Button's showcase is taller than the stage on a phone.
    await railTab(page, "Style").click();
    await page
      .getByRole("radiogroup", { name: "Device" })
      .getByRole("radio", { name: "Phone" })
      .click();
    await page
      .getByRole("radiogroup", { name: "Zoom" })
      .getByRole("radio", { name: "100%" })
      .click();
    const scroller = page.getByTestId("device-scroller");
    await scroller.evaluate((element) => element.scrollTo(0, 200));
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBe(200);
    expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll);
  });

  test("shows five look tiles with Flat pressed, and draws the example in the picked look in place", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    const looks = rail(page).getByRole("group", { name: "Look" });
    await expect(looks.getByRole("button")).toHaveCount(5);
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
    const mark = await markFrame(page);
    await looks.getByRole("button", { name: "Brutal" }).click();
    await expect(looks.getByRole("button", { name: "Brutal" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(rail(page).getByTestId("look-name")).toHaveText("Brutal");
    await expect(frame(page).locator('body[data-look="brutal"] main[data-ready]')).toBeAttached();
    await expectSameFrame(page, mark);
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.getByTestId("example-source")).toHaveText(code ?? "");
  });

  test("keeps the look on the next component page, stored with theme and mode", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    await rail(page).getByRole("button", { name: "Material" }).click();
    await expect(frame(page).locator('main[data-look="material"]')).toBeAttached();
    expect(await stored(page)).toMatchObject({ look: "material", theme: "kolam" });
    await page.goto("/docs/components/dialog");
    await expect(rail(page).getByRole("button", { name: "Material" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(preview(page)).toHaveAttribute("src", /look=material/);
  });

  test("Reset sets the open tab back: Style's choices on Style, the props on Props", async ({
    page,
  }) => {
    await page.goto("/docs/components/field");
    await rail(page).getByRole("button", { name: "Glass" }).click();
    await rail(page)
      .getByRole("group", { name: "Mode" })
      .getByRole("button", { name: "Dark" })
      .click();
    await railTab(page, "Props").click();
    await panel(page).getByRole("switch", { name: "Error" }).click();
    await expect(frame(page).locator('main[data-mode="dark"][data-look="glass"]')).toBeAttached();
    await rail(page).getByRole("button", { name: "Reset" }).click();
    // Only the props went back.
    await expect(panel(page).getByRole("switch", { name: "Error" })).not.toBeChecked();
    expect(await stored(page)).toMatchObject({ look: "glass", mode: "dark" });
    await panel(page).getByRole("switch", { name: "Error" }).click();
    await railTab(page, "Style").click();
    await rail(page).getByRole("button", { name: "Reset" }).click();
    await expect(rail(page).getByRole("button", { name: "Flat" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      frame(page).locator("main[data-ready]:not([data-look])[data-mode=light]"),
    ).toBeAttached();
    expect(await stored(page)).toMatchObject({ look: "flat", mode: "light", railTab: "style" });
    // The props stayed.
    await railTab(page, "Props").click();
    await expect(panel(page).getByRole("switch", { name: "Error" })).toBeChecked();
  });
});

test.describe("US-CMP-42 The Style and Props tabs (D-211)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the example as written on Style, and one instance on Props, in place", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await expect(ready(page)).toBeAttached();
    expect(await frame(page).locator("main").getByRole("button").count()).toBeGreaterThan(10);
    await expect(page.getByTestId("stage-caption")).toHaveCount(0);
    const mark = await markFrame(page);
    await railTab(page, "Props").click();
    await expect(single(page)).toBeAttached();
    await expect(frame(page).locator("main").getByRole("button")).toHaveCount(1);
    await expect(frame(page).locator("main").getByRole("button")).toHaveText("Default");
    await expect(page.getByTestId("preview-announcement")).toHaveText("Showing one Button");
    await expect(page.getByTestId("stage-caption")).toHaveText("<Button>");
    await railTab(page, "Style").click();
    await expect(single(page)).toHaveCount(0);
    await expect
      .poll(() => frame(page).locator("main").getByRole("button").count())
      .toBeGreaterThan(10);
    await expect(page.getByTestId("preview-announcement")).toHaveText(
      "Showing the Default example",
    );
    await expect(page.getByRole("button", { name: "Show all examples" })).toHaveCount(0);
    await expectSameFrame(page, mark);
  });

  test("shows one instance on Props whatever example is picked, and Style ignores the props", async ({
    page,
  }) => {
    await page.goto("/docs/components/button?example=with-icons");
    await railTab(page, "Props").click();
    await panel(page).getByRole("switch", { name: "Loading" }).click();
    await expect(frame(page).locator("main").getByRole("button")).toHaveCount(1);
    await expect(frame(page).locator("main").getByRole("button")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    await railTab(page, "Style").click();
    await expect(single(page)).toHaveCount(0);
    // The example as written: none of its buttons is loading.
    await expect
      .poll(() => frame(page).locator("main").getByRole("button").count())
      .toBeGreaterThan(1);
    await expect(frame(page).locator("button[aria-busy=true]")).toHaveCount(0);
    // The props are kept for when Props opens again.
    await railTab(page, "Props").click();
    await expect(panel(page).getByRole("switch", { name: "Loading" })).toBeChecked();
    await expect(frame(page).locator("main").getByRole("button")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  test("updates the instance in place as a prop changes, marking it, counting it and writing it in the caption", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    // The showcase's outline and small buttons, to compare the single instance with.
    const outline = frame(page).getByRole("button", { name: "Outline", exact: true });
    const small = frame(page).getByRole("button", { name: "Small", exact: true });
    await expect(outline).toBeVisible();
    const background = (locator: typeof outline) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor);
    const target = await background(outline);
    const smallHeight = (await small.boundingBox())?.height;
    await railTab(page, "Props").click();
    await expect(single(page)).toBeAttached();
    const mark = await markFrame(page);
    await panel(page).getByRole("combobox", { name: "Variant" }).click();
    await page.getByRole("option", { name: "Outline" }).click();
    await panel(page)
      .getByRole("radiogroup", { name: "Size" })
      .getByRole("radio", { name: "sm" })
      .click();
    await expect(page.getByTestId("stage-caption")).toHaveText(
      '<Button variant="outline" size="sm">',
    );
    await expect(railTab(page, "Props")).toContainText("2");
    await expect(page.getByTestId("props-count")).toHaveText(", 2 changed");
    await expect(panel(page).locator("[data-changed-dot]")).toHaveCount(2);
    const root = frame(page).getByRole("button", { name: "Default", exact: true });
    await expect.poll(() => background(root)).toBe(target);
    await expect.poll(async () => (await root.boundingBox())?.height).toBe(smallHeight);
    await panel(page).getByRole("textbox", { name: "Label" }).fill("New project");
    await expect(single(page).getByRole("button", { name: "New project" })).toBeVisible();
    await expectSameFrame(page, mark);
    // Props are never stored.
    expect(JSON.stringify(await stored(page))).not.toContain("outline");
  });

  test("copies the caption's JSX", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/components/button");
    await railTab(page, "Props").click();
    await panel(page).getByRole("switch", { name: "Loading" }).click();
    await page.getByRole("button", { name: "Copy JSX" }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe("<Button loading>");
  });

  test("picking another example on Props returns to Style, resets the props and loads it", async ({
    page,
  }) => {
    await page.goto("/docs/components/badge");
    await railTab(page, "Props").click();
    await panel(page).getByRole("switch", { name: "Dot" }).click();
    await expect(single(page)).toBeAttached();
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "All variants" }).click();
    await expect(preview(page)).toHaveAttribute("src", /example=all-variants/);
    await expect(preview(page)).not.toHaveAttribute("src", /view=single/);
    await expect(single(page)).toHaveCount(0);
    expect((await stored(page)).railTab).toBe("style");
    await page.getByRole("button", { name: "Show customise panel" }).click();
    await expect(railTab(page, "Style")).toHaveAttribute("aria-selected", "true");
    await railTab(page, "Props").click();
    await expect(panel(page).getByRole("switch", { name: "Dot" })).not.toBeChecked();
    await expect(page.getByTestId("props-count")).toHaveCount(0);
  });

  test("merges an example's declared controls in, seeding their values (Field's Label and Required)", async ({
    page,
  }) => {
    await page.goto("/docs/components/input");
    await railTab(page, "Props").click();
    const props = panel(page);
    await expect(props.getByRole("radiogroup", { name: "Label" }).getByRole("radio")).toHaveText([
      "Above",
      "Floating",
      "Side",
    ]);
    await expect(props.getByRole("switch", { name: "Required" })).not.toBeChecked();
    await expect(props.getByRole("switch", { name: "Description" })).toBeChecked();
    await expect(props.getByRole("radiogroup", { name: "Size" })).toBeVisible();
    await expect(page.getByTestId("stage-caption")).toHaveText(
      '<Field label="Email" description="…">',
    );
    await props
      .getByRole("radiogroup", { name: "Label" })
      .getByRole("radio", { name: "Floating" })
      .click();
    await props
      .getByRole("radiogroup", { name: "Size" })
      .getByRole("radio", { name: "lg" })
      .click();
    await expect(page.getByTestId("stage-caption")).toHaveText(
      '<Field label="Email" labelPlacement="floating" description="…"> <Input size="lg">',
    );
    await expect(single(page).locator("[data-slot=field]")).toHaveCount(1);
    const field = single(page).locator("[data-slot=field]");
    await expect(field).toHaveAttribute("data-label-placement", "floating");
    // lg is 44 px, and a floating label makes it 1rem taller.
    await expect
      .poll(async () => (await field.getByRole("textbox").boundingBox())?.height)
      .toBe(60);
  });

  test("gives Field itself a single instance with its declared controls", async ({ page }) => {
    await page.goto("/docs/components/field?example=sign-up-form");
    await railTab(page, "Props").click();
    await panel(page).getByRole("switch", { name: "Required" }).click();
    await expect(single(page).getByRole("textbox", { name: /Email/ })).toHaveAttribute(
      "aria-required",
      "true",
    );
    await expect(page.getByTestId("stage-caption")).toHaveText(
      '<Field label="Email" required description="…">',
    );
  });

  test("names the props it can't adjust, and says when nothing can be adjusted", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await railTab(page, "Props").click();
    const props = panel(page);
    await expect(props.getByRole("combobox", { name: "Variant" })).toBeVisible();
    await expect(props.getByRole("radiogroup", { name: "Size" })).toBeVisible();
    await expect(props.getByRole("switch", { name: "Loading" })).toBeVisible();
    await expect(props.getByRole("combobox", { name: "Start icon" })).toHaveText("None");
    await expect(props.getByRole("combobox", { name: "End icon" })).toHaveText("None");
    await expect(props.getByRole("textbox", { name: "Label" })).toHaveValue("Default");
    await expect(props.getByTestId("not-adjustable")).toHaveText(
      "Not adjustable here: render, asChild, onClick",
    );
    await expect(props).toContainText("Props reset when you pick another example.");
    await page.goto("/docs/components/kbd");
    // The open tab is remembered across pages.
    await expect(railTab(page, "Props")).toHaveAttribute("aria-selected", "true");
    await expect(panel(page).getByTestId("nothing-to-adjust")).toHaveText("Nothing to adjust here");
    await expect(single(page)).toBeAttached();
  });

  test("sets an icon slot from the icon select", async ({ page }) => {
    await page.goto("/docs/components/button");
    await railTab(page, "Props").click();
    await panel(page).getByRole("combobox", { name: "Start icon" }).click();
    await expect(page.getByRole("option")).toHaveText([
      "None",
      "Arrow right",
      "Plus",
      "Download",
      "Check",
      "Search",
    ]);
    await page.getByRole("option", { name: "Plus" }).click();
    await expect(page.getByTestId("stage-caption")).toHaveText("<Button startIcon={<PlusIcon />}>");
    await expect(single(page).getByRole("button", { name: "Default" }).locator("svg")).toHaveCount(
      1,
    );
  });

  test("sets a number from a number field, kept to its documented range", async ({ page }) => {
    await page.goto("/docs/components/progress");
    await railTab(page, "Props").click();
    const value = panel(page).getByRole("textbox", { name: "Value" });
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
      "/preview/button?view=single&p.children=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E&p.startIcon=__proto__",
    );
    await expect(page.locator("main[data-ready] [data-single-instance]")).toBeAttached();
    await expect(page.locator("main").getByRole("button")).toHaveText(
      "<img src=x onerror=alert(1)>",
    );
    await expect(page.locator("main img")).toHaveCount(0);
    await expect(page.locator("main").getByRole("button").locator("svg")).toHaveCount(0);
    await page.goto("/preview/progress?view=single&p.value=500");
    await expect(page.locator("main[data-ready] [data-single-instance]")).toBeAttached();
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "64");
    // Props go only to the single instance; the example ignores them.
    await page.goto("/preview/button?view=example&p.loading=true");
    await expect(page.locator("main[data-ready]")).toBeAttached();
    await expect(page.locator("[data-single-instance]")).toHaveCount(0);
    await expect(page.locator("button[aria-busy=true]")).toHaveCount(0);
    // With no view, props show the single instance they apply to.
    await page.goto("/preview/button?p.loading=true");
    await expect(page.locator("main[data-ready] [data-single-instance]")).toBeAttached();
    await expect(page.locator("main button[aria-busy=true]")).toHaveCount(1);
  });

  test("takes state messages only from its own page, checked like the query", async ({ page }) => {
    await page.goto("/preview/button?view=single");
    await expect(page.locator("main[data-ready]")).toBeAttached();
    // A message from the frame's own window, not its parent, is ignored.
    await page.evaluate(() =>
      window.postMessage(
        {
          type: "kolam:preview-state",
          v: 1,
          seq: 5,
          theme: "turmeric",
          mode: "dark",
          look: "brutal",
          view: "single",
          props: { loading: true },
        },
        window.location.origin,
      ),
    );
    await page.waitForTimeout(300);
    await expect(page.locator("main")).toHaveAttribute("data-seq", "0");
    await expect(page.locator("main")).toHaveAttribute("data-mode", "light");
  });
});

test.describe("US-CMP-42 Reloads: a new example or primitives (D-211)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("keeps the old preview dimmed with a spinner until the new one is ready", async ({
    page,
  }) => {
    await page.goto("/docs/components/dialog");
    await expect(ready(page)).toBeAttached();
    // Hold the next preview route back, so the waiting state can be seen.
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(/\/preview\/dialog\?.*primitives=radix/, async (route) => {
      await held;
      await route.continue();
    });
    await page
      .getByRole("radiogroup", { name: "Primitives" })
      .getByRole("radio", { name: "Radix" })
      .click();
    const loading = page.getByRole("status", { name: "Loading preview" });
    await expect(loading).toBeVisible();
    await expect(page.getByTestId("component-preview-next")).toBeAttached();
    // The old frame stays on screen, dimmed and busy.
    await expect(preview(page)).toBeVisible();
    await expect(preview(page)).not.toHaveAttribute("src", /primitives=radix/);
    const busy = preview(page).locator("xpath=..");
    await expect(busy).toHaveAttribute("aria-busy", "true");
    expect(
      Number(await busy.evaluate((element) => getComputedStyle(element).opacity)),
    ).toBeLessThan(0.5);
    release();
    await expect(preview(page)).toHaveAttribute("src", /primitives=radix/);
    await expect(loading).toHaveCount(0);
    await expect(page.getByTestId("component-preview-next")).toHaveCount(0);
    await expect(preview(page).locator("xpath=..")).not.toHaveAttribute("aria-busy", "true");
    await expect(ready(page)).toBeAttached();
  });

  test("loads a new example behind the shown one and swaps once it is ready", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await expect(ready(page)).toBeAttached();
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "Destructive confirmation" }).click();
    await expect(preview(page)).toHaveAttribute("src", /example=destructive-confirmation/);
    await expect(frame(page).getByRole("dialog", { name: "Delete project?" })).toBeVisible();
    await expect(page.getByTestId("component-preview-next")).toHaveCount(0);
  });
});

test.describe("US-CMP-42 The Code tab and the folding rail (D-202, D-211)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("hides the rail in the Code tab, gives the code the full width at 560 px, and puts Base UI · Radix, labelled Primitives, in its header", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.getByTestId("customise-rail")).toHaveCount(0);
    const section = await page.locator("#preview").boundingBox();
    const code = await page.getByTestId("example-source").boundingBox();
    expect(Math.abs((code?.width ?? 0) - (section?.width ?? 0))).toBeLessThan(4);
    const layout = await page.getByTestId("preview-layout").boundingBox();
    expect(Math.round(layout?.height ?? 0)).toBe(560);
    // The code scrolls inside the block.
    const pre = page.getByTestId("example-source").locator("pre");
    expect(await pre.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    const header = page.getByTestId("code-header");
    const primitives = header.getByRole("radiogroup", { name: "Primitives" });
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
    await primitives.getByRole("radio", { name: "Radix" }).click();
    await expect(page.getByTestId("example-source")).toContainText("export function ButtonDemo()");
    expect((await stored(page)).primitives).toBe("radix");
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
    expect((await stored(page)).rail).toBe("closed");
    await page.goto("/docs/components/dialog");
    await page.getByRole("button", { name: "Show customise panel" }).click();
    await expect(rail(page)).toBeVisible();
    expect((await stored(page)).rail).toBe("open");
  });

  test("starts All variants with the rail folded, unless the reader opened it there", async ({
    page,
  }) => {
    await page.goto("/docs/components/button?example=all-variants");
    await expect(page.getByRole("button", { name: "Show customise panel" })).toBeVisible();
    await expect(rail(page)).toBeHidden();
    await page.getByRole("button", { name: "Show customise panel" }).click();
    await expect(rail(page)).toBeVisible();
    // The stored choice for other examples stays open.
    expect((await stored(page)).rail ?? "open").toBe("open");
    await page.getByRole("combobox", { name: "Example" }).click();
    await page.getByRole("option", { name: "Default" }).click();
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
    const boxes = await panels.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect()),
    );
    for (const box of boxes) expect(box.width).toBeGreaterThanOrEqual(376);
  });
});

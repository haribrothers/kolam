import { expect, test } from "@playwright/test";
import { openLooksShowcase, showcaseLooks } from "./looks-showcase";

const popups = [
  ["Dialog", "dialog-content"],
  ["Menu", "dropdown-menu-popup"],
  ["Toast", "toast"],
  ["Tooltip", "tooltip"],
  ["Sheet", "sheet-content"],
] as const;

const backgrounds = [
  ["Look ground", "look"],
  ["Aurora photo", "aurora"],
  ["Room photo", "room"],
  ["Tram photo", "tram"],
  ["Dot grid", "dots"],
  ["Grain", "grain"],
  ["Molten", "molten"],
  ["Satin waves", "waves"],
  ["Blinds", "blinds"],
  ["Drifting blobs", "blobs"],
] as const;

test.describe("US-TOK-22 looks showcase", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("loads the sample screen on the stage with the control rail beside it", async ({ page }) => {
    const { stage, rail } = await openLooksShowcase(page);
    await expect(page.getByRole("heading", { level: 1, name: "Looks" })).toBeVisible();
    // App header, a card with a form, tabs, an invoice list, the photo card with its player and
    // the open popup.
    await expect(stage.locator("header[data-chrome]")).toContainText("Acme");
    await expect(stage.getByRole("textbox", { name: "Full name" })).toHaveValue("Priya Raman");
    await expect(stage.getByRole("tablist", { name: "Invoice views" })).toBeVisible();
    await expect(
      stage.getByRole("list", { name: "Recent invoices" }).getByRole("listitem"),
    ).toHaveCount(4);
    const photo = stage.locator("[data-slot=looks-photo]");
    await expect(photo).toHaveAttribute("data-backdrop", "dark");
    await expect(photo.locator("[data-float]")).toBeVisible();
    await expect(stage.locator("[data-slot=dropdown-menu-popup]")).toContainText("Download PDF");
    // The rail holds every control, side by side with the stage.
    for (const name of ["View", "Glass material", "Radius", "Mode", "Transparency", "Photo"]) {
      await expect(rail.getByRole("radiogroup", { name })).toBeVisible();
    }
    for (const name of ["Look", "Motion scheme", "Background", "Popup"]) {
      await expect(rail.getByRole("group", { name })).toBeVisible();
    }
    await expect(rail.getByRole("heading", { name: "Effects" })).toBeVisible();
    await expect(rail.getByRole("button", { name: "Ripple" })).toBeVisible();
    await expect(rail.getByRole("button", { name: "Moving highlight" })).toBeVisible();
    const [stageBox, railBox] = await Promise.all([stage.boundingBox(), rail.boundingBox()]);
    expect(railBox?.x).toBeGreaterThan((stageBox?.x ?? 0) + (stageBox?.width ?? 0) - 1);
  });

  test("folds Scene and Effects so the rail fits a 1280 × 800 window, and opens them on click", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const { rail, openSection } = await openLooksShowcase(page, "", { open: false });
    const trigger = (name: string) => rail.getByRole("button", { name, exact: true });
    await expect(trigger("Look")).toHaveAttribute("aria-expanded", "true");
    await expect(trigger("Scene")).toHaveAttribute("aria-expanded", "false");
    await expect(trigger("Effects")).toHaveAttribute("aria-expanded", "false");
    await expect(rail.getByRole("group", { name: "Background" })).toHaveCount(0);
    // It fits under the 64 px header with room to spare, so it sticks without scrolling the page.
    const box = await rail.boundingBox();
    expect(box?.height).toBeLessThanOrEqual(800 - 80 - 16);
    await openSection("Effects");
    await expect(rail.getByRole("slider", { name: "Refraction", exact: true })).toBeVisible();
  });

  test("opens Scene when the link sets a background, popup or photo", async ({ page }) => {
    const { rail } = await openLooksShowcase(page, "?bg=dots", { open: false });
    await expect(rail.getByRole("button", { name: "Scene", exact: true })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(rail.getByRole("group", { name: "Background" })).toBeVisible();
  });

  test("puts the stage and every Compare tile on the picked background", async ({ page }) => {
    const showcase = await openLooksShowcase(page);
    for (const [name, id] of backgrounds) {
      await showcase.pickBackground(name);
      await expect(showcase.stage.locator(":scope > [data-background]")).toHaveAttribute(
        "data-background",
        id,
      );
    }
    await showcase.pickBackground("Tram photo");
    await showcase.view("Compare");
    const tiles = showcase.compare.locator("[data-look]");
    await expect(tiles).toHaveCount(5);
    for (const tile of await tiles.all()) {
      await expect(tile.locator(":scope > [data-background]")).toHaveAttribute(
        "data-background",
        "tram",
      );
    }
    // The look's own ground is each look's backdrop token.
    await showcase.pickBackground("Look ground");
    const ground = await showcase.compare
      .locator("[data-testid=looks-tile-glass] > [data-background]")
      .evaluate((node) => getComputedStyle(node).backgroundImage);
    expect(ground).toContain("radial-gradient");
  });

  test("animated backgrounds run, follow the pointer, and stop off screen", async ({ page }) => {
    const showcase = await openLooksShowcase(page);
    await showcase.pickBackground("Molten");
    // Reaching Molten low in the open rail can scroll the stage away; it runs once it is back.
    await page.evaluate(() => window.scrollTo(0, 0));
    const canvas = showcase.stage.locator("[data-background-canvas=molten]");
    await expect(canvas).toHaveAttribute("data-running", "");
    // Off screen, it stops. Room under the page lets the stage scroll right out of view.
    await page.evaluate(() => {
      document.body.style.paddingBottom = "200vh";
      window.scrollTo(0, document.body.scrollHeight);
    });
    await expect(canvas).not.toHaveAttribute("data-running", "");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(canvas).toHaveAttribute("data-running", "");
    await showcase.pickBackground("Drifting blobs");
    const blobs = showcase.stage.locator("[data-looks-blobs]");
    await expect(blobs).toBeVisible();
    await expect(blobs).not.toHaveAttribute("data-paused", "");
  });

  test("animated backgrounds stand still with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const showcase = await openLooksShowcase(page);
    for (const name of ["Molten", "Satin waves", "Blinds"]) {
      await showcase.pickBackground(name);
      const canvas = showcase.stage.locator("[data-background-canvas]");
      await expect(canvas).toBeVisible();
      await expect(canvas).not.toHaveAttribute("data-running", "");
    }
    await showcase.pickBackground("Drifting blobs");
    const spot = showcase.stage.locator("[data-looks-blobs] > span").first();
    await expect
      .poll(() => spot.evaluate((node) => getComputedStyle(node).animationName))
      .toBe("none");
  });

  test("without WebGL an animated background shows the look's ground", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        kind: string,
        ...rest: unknown[]
      ) {
        if (kind === "webgl" || kind === "webgl2") return null;
        return (original as (...args: unknown[]) => unknown).call(this, kind, ...rest);
      } as typeof original;
    });
    const showcase = await openLooksShowcase(page);
    await showcase.pickBackground("Satin waves");
    const layer = showcase.stage.locator(":scope > [data-background]");
    await expect(layer).toHaveAttribute("data-background", "look");
    await expect(layer).toHaveAttribute("data-fallback", "waves");
  });

  test("shows the picked popup open on the stage and in every Compare tile", async ({ page }) => {
    const showcase = await openLooksShowcase(page);
    for (const [name, slot] of popups) {
      await showcase.pickPopup(name);
      await expect(showcase.stage.locator(`[data-slot=${slot}]`)).toBeVisible();
    }
    await showcase.view("Compare");
    for (const [name, slot] of popups) {
      await showcase.pickPopup(name);
      for (const [id] of showcaseLooks) {
        await expect(
          page.getByTestId(`looks-tile-${id}`).locator(`[data-slot=${slot}]`),
        ).toBeVisible();
      }
    }
  });

  test("Liquid turns on glass refraction and specular in Chromium", async ({ page }) => {
    const showcase = await openLooksShowcase(page);
    await showcase.radio("Glass material", "Liquid").click();
    const chrome = showcase.stage.locator("header[data-chrome]");
    // A lensed edge (the displacement filter in backdrop-filter) and the rim's light.
    await expect
      .poll(() => chrome.evaluate((node) => (node as HTMLElement).style.backdropFilter))
      .toContain("url(");
    await expect(chrome).toHaveAttribute("data-specular", "");
    await expect(showcase.stage.locator("[data-float]")).toHaveAttribute("data-specular", "");
    await expect(page.getByTestId("liquid-note")).toHaveCount(0);
  });

  test("Liquid says it needs Chromium where refraction can't run", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
    });
    const showcase = await openLooksShowcase(page);
    await showcase.radio("Glass material", "Liquid").click();
    await expect(page.getByTestId("liquid-note")).toHaveText(
      "Liquid refraction needs a Chromium browser. This shows frosted glass.",
    );
    const chrome = showcase.stage.locator("header[data-chrome]");
    expect(await chrome.evaluate((node) => (node as HTMLElement).style.backdropFilter)).toBe("");
  });

  test("each effect slider changes its token and the token panel marks it changed", async ({
    page,
  }) => {
    const showcase = await openLooksShowcase(page);
    const sliders = [
      ["Refraction", "--glass-refraction", "49", "Effects"],
      ["Liquid blur", "--glass-liquid-blur", "4px", "Effects"],
      ["Frost blur", "--overlay-filter", "blur(29px) saturate(180%)", "Overlays"],
      ["Tint", "--overlay-bg", "color-mix(in oklab, var(--popover) 67%, transparent)", "Overlays"],
      ["Highlight size", "--specular-size", "181px", "Effects"],
      ["Highlight intensity", "--specular-intensity", "21%", "Effects"],
    ] as const;
    for (const [name, token, value, group] of sliders) {
      await showcase.slider(name).focus();
      await page.keyboard.press("ArrowRight");
      await expect
        .poll(() =>
          showcase.stage.evaluate(
            (node, name) => (node as HTMLElement).style.getPropertyValue(name),
            token,
          ),
        )
        .toBe(value);
      const row = showcase.tokens
        .getByRole("table", { name: `${group} tokens` })
        .locator(`[data-token="${token.slice(2)}"]`);
      await expect(row).toHaveAttribute("data-changed", "");
      await expect(row).toContainText(value);
      await expect(row).toContainText("changed");
    }
    // Reset puts every slider back.
    await showcase.rail.getByRole("button", { name: "Reset" }).click();
    await expect(showcase.tokens.locator("[data-changed]")).toHaveCount(0);
    expect(
      await showcase.stage.evaluate((node) =>
        (node as HTMLElement).style.getPropertyValue("--overlay-bg"),
      ),
    ).toBe("");
  });

  test("warns next to Copy CSS when Tint drops below the readable minimum", async ({ page }) => {
    const showcase = await openLooksShowcase(page);
    const warning = showcase.tokens.getByTestId("looks-tint-warning");
    await expect(warning).toHaveCount(0);
    // 66% by default; 62% is the lowest that keeps 4.5:1 on overlays.
    await showcase.slider("Tint").focus();
    for (let step = 0; step < 4; step++) await page.keyboard.press("ArrowLeft");
    await expect(warning).toHaveCount(0);
    await page.keyboard.press("ArrowLeft");
    await expect(warning).toContainText("At 61%, text on dialogs and menus drops below 4.5:1");
    await expect(warning).toContainText("62% or more keeps it readable");
    await page.keyboard.press("ArrowRight");
    await expect(warning).toHaveCount(0);
  });

  test("Compare shows the five looks side by side with the same DOM", async ({ page }) => {
    const showcase = await openLooksShowcase(page);
    await showcase.pickPopup("Dialog");
    await showcase.view("Compare");
    await expect(showcase.stage).toHaveCount(0);
    for (const [id, name] of showcaseLooks) {
      const tile = page.getByTestId(`looks-tile-${id}`);
      await expect(tile).toHaveAttribute("data-look", id);
      await expect(tile.locator("xpath=..").getByText(name, { exact: true })).toBeVisible();
    }
    // The same markup in every tile, once React's generated ids are set aside.
    const markup = await showcase.compare.locator("[data-look]").evaluateAll((tiles) =>
      tiles.map((tile) =>
        tile.innerHTML
          .replace(/_r_[\w]+_/g, "id")
          .replace(/(id|for|aria-[a-z]+)="[^"]*"/g, '$1=""')
          .replace(/style="[^"]*"/g, ""),
      ),
    );
    expect(new Set(markup).size).toBe(1);
    // Only the look's tokens differ: a Brutal card has its hard shadow, a Flat one none.
    const shadow = (id: string) =>
      page
        .getByTestId(`looks-tile-${id}`)
        .locator("[data-slot=card]")
        .evaluate((node) => getComputedStyle(node).boxShadow);
    expect(await shadow("flat")).not.toContain("5px 5px 0px 0px");
    expect(await shadow("brutal")).toContain("5px 5px 0px 0px");
    await expect(showcase.compare).toContainText("Same markup in every tile");
  });

  test("lists a look's suggestions with their commands, and Apply applies them", async ({
    page,
  }) => {
    const showcase = await openLooksShowcase(page);
    const suggestion = page.getByTestId("looks-suggestion");
    await expect(suggestion).toContainText(
      "Glass suggests the expressive motion scheme and the moving highlight effect.",
    );
    await expect(suggestion).toContainText("npx kolamui theme set look=glass motion=expressive");
    await expect(suggestion).toContainText("npx kolamui add specular");
    await suggestion.getByRole("button", { name: "Apply" }).click();
    await expect(showcase.toggle("Motion scheme", "Expressive")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(showcase.rail.getByRole("button", { name: "Moving highlight" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(showcase.stage).toHaveAttribute("data-scheme", "expressive");

    await showcase.pickLook("Enterprise-sharp");
    await expect(suggestion).toContainText(
      "npx kolamui theme set look=enterprise radius=none motion=productive",
    );
    await suggestion.getByRole("button", { name: "Apply" }).click();
    await expect(showcase.radio("Radius", "None")).toHaveAttribute("aria-checked", "true");
    await expect(showcase.stage).toHaveAttribute("data-radius", "none");
    await expect(showcase.toggle("Motion scheme", "Productive")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("the token panel stacks the look's groups like the colour groups, and copies the CSS", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const showcase = await openLooksShowcase(page);
    const { tokens } = showcase;
    await expect(tokens).toContainText('Glass sets 29 tokens in [data-look="glass"].');
    // Every group is a heading with its count over its own table, all open.
    await expect(tokens.getByRole("heading", { level: 3 })).toHaveText([
      "Page 1",
      "Chrome 3",
      "Floating controls 3",
      "Overlays 5",
      "Cards 5",
      "Fields 2",
      "Buttons 3",
      "Tabs 4",
      "Effects 4",
      'Photo · data-backdrop="dark" · 10 · set by the photo\'s hint',
    ]);
    await expect(tokens.getByRole("table")).toHaveCount(9);
    const chrome = tokens.getByRole("table", { name: "Chrome tokens" });
    await expect(chrome).toBeVisible();
    // The light value with the dark one under it, and the HC marker for a token that turns solid.
    const alpha = chrome.locator('[data-token="chrome-alpha"]');
    await expect(alpha).toContainText("55%");
    await expect(alpha).toContainText("Dark 58%");
    await expect(alpha).toHaveAttribute("data-solid", "");
    await expect(alpha.getByRole("button", { name: /^HC/ })).toBeVisible();
    const effects = tokens.getByRole("table", { name: "Effects tokens" });
    await expect(effects.locator('[data-token="specular-intensity"]')).toContainText("20%");
    await expect(effects.locator('[data-token="specular-size"]')).toContainText("180px");
    // The photo's backdrop hint is its own group, collapsed until opened.
    const photo = tokens.locator('[data-token-group="photo"]');
    await expect(photo.getByRole("table")).toHaveCount(0);
    await photo.getByRole("button", { name: /^Photo/ }).click();
    await expect(photo.locator('[data-token="float-bg"]')).toContainText("rgb(0 0 0 / 0.34)");
    // In high contrast the note says the HC tokens are reset.
    await showcase.pickMode("High contrast");
    await expect(tokens).toContainText("the tokens marked HC are reset to initial");
    await showcase.pickMode("Light");

    // Copy CSS copies the look block with the slider changes.
    await showcase.slider("Tint").focus();
    await page.keyboard.press("ArrowRight");
    await showcase.slider("Highlight size").focus();
    await page.keyboard.press("ArrowRight");
    await tokens.getByRole("button", { name: "Copy CSS" }).click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("/* kolam:look glass */");
    expect(copied).toContain("--overlay-bg: color-mix(in oklab, var(--popover) 67%, transparent);");
    expect(copied).toContain("--specular-size: 181px;");
    expect(copied).toContain("/* kolam:look end */");

    // Flat sets nothing.
    await showcase.pickLook("Flat");
    await expect(tokens).toContainText("Flat sets no tokens");
  });

  test("is a site page with a link to the Looks docs, and Styling in the header is current", async ({
    page,
  }) => {
    await openLooksShowcase(page);
    // A full-width site page: no docs sidebar and no breadcrumb.
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toHaveCount(0);
    const nav = page.getByRole("banner").getByRole("navigation", { name: "Main" });
    // Looks sits in the Styling menu: the header marks that group as the current one.
    await expect(nav.getByRole("button", { name: "Styling" })).toHaveAttribute("data-current");
    await page
      .getByRole("link", { name: "Read the docs: setting a look, its tokens and Glass →" })
      .click();
    await expect(page).toHaveURL(/\/docs\/looks$/);
    await expect(page.getByRole("heading", { level: 1, name: "Looks" })).toBeVisible();
  });

  test("records every control in the URL without adding history entries", async ({ page }) => {
    await page.goto("/");
    const showcase = await openLooksShowcase(page);
    // Nothing changed: the URL stays plain.
    await expect(page).toHaveURL(/\/looks$/);
    const length = await page.evaluate(() => history.length);
    await page.evaluate(() => window.scrollTo(0, 300));
    await showcase.pickLook("Brutal");
    await showcase.radio("Radius", "L").click();
    await showcase.pickMode("Dark");
    await showcase.radio("Transparency", "Reduce").click();
    await showcase.toggle("Motion scheme", "Calm").click();
    await showcase.pickBackground("Dot grid");
    await showcase.pickPopup("Dialog");
    // The dialog is open on the stage; the rest of the rail is reached through the page. The
    // control sits below the fold here, so the click is sent without scrolling it into view: the
    // check is that the page itself doesn't move.
    await showcase.radio("Photo", "Tram").dispatchEvent("click");
    await expect
      .poll(() => new URL(page.url()).search)
      .toBe(
        "?look=brutal&radius=lg&mode=dark&transparency=reduce&motion=calm&bg=dots&popup=dialog&photo=tram",
      );
    expect(await page.evaluate(() => history.length)).toBe(length);
    expect(await page.evaluate(() => window.scrollY)).toBe(300);
    // Back to a default: that setting leaves the URL.
    await showcase.radio("Radius", "M").click({ force: true });
    await expect.poll(() => new URL(page.url()).search).not.toContain("radius=");
    // Glass material and Compare.
    await showcase.pickLook("Glass");
    await showcase.radio("Glass material", "Liquid").click({ force: true });
    await showcase.view("Compare");
    await expect.poll(() => new URL(page.url()).search).toContain("view=compare");
    await expect.poll(() => new URL(page.url()).search).toContain("material=liquid");
  });

  test("opening a URL restores the setup it records", async ({ page }) => {
    const showcase = await openLooksShowcase(
      page,
      "?look=brutal&radius=none&mode=dark&transparency=reduce&motion=snappy&bg=dots&popup=toast&photo=room",
    );
    await expect(showcase.stage).toHaveAttribute("data-look", "brutal");
    await expect(showcase.stage).toHaveAttribute("data-radius", "none");
    await expect(showcase.stage).toHaveAttribute("data-mode", "dark");
    await expect(showcase.stage).toHaveAttribute("data-transparency", "reduce");
    await expect(showcase.stage).toHaveAttribute("data-scheme", "snappy");
    await expect(showcase.stage.locator(":scope > [data-background]")).toHaveAttribute(
      "data-background",
      "dots",
    );
    await expect(showcase.stage.locator("[data-slot=toast]")).toBeVisible();
    await expect(showcase.stage.locator("[data-slot=looks-photo]")).toHaveAttribute(
      "data-backdrop",
      "light",
    );
    await expect(showcase.toggle("Look", "Brutal")).toHaveAttribute("aria-pressed", "true");

    await openLooksShowcase(page, "?view=compare&material=liquid");
    await expect(page.getByTestId("looks-compare")).toBeVisible();
    await expect(showcase.radio("Glass material", "Liquid")).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  test("a missing or unknown value falls back to its default", async ({ page }) => {
    const showcase = await openLooksShowcase(page, "?look=neon&mode=sepia&bg=&popup=menu");
    await expect(showcase.stage).toHaveAttribute("data-look", "glass");
    await expect(showcase.stage).toHaveAttribute("data-mode", "light");
    await expect(showcase.stage.locator(":scope > [data-background]")).toHaveAttribute(
      "data-background",
      "look",
    );
    await expect(showcase.stage.locator("[data-slot=dropdown-menu-popup]")).toBeVisible();
    // Defaults and unknown values leave the URL.
    await expect.poll(() => new URL(page.url()).search).toBe("");
  });

  test("the theming page opens the Looks page and links to the Looks docs", async ({ page }) => {
    await page.goto("/docs/theming");
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "See it on the Looks page" })).toHaveAttribute(
      "href",
      "/looks",
    );
    await expect(main.locator('article a[href="/docs/looks"]')).toHaveCount(1);
    await main.getByRole("link", { name: "Compare the looks" }).click();
    await expect(page).toHaveURL(/\/looks$/);
    await expect(page.getByTestId("looks-stage")).toBeVisible();
  });
});

test.describe("US-TOK-22 Looks docs page", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("shows glass refraction and the moving highlight live, the light following the pointer", async ({
    page,
  }) => {
    await page.goto("/docs/looks");
    const liquid = page.locator("[data-glass-effect-preview=glass-refraction]");
    const highlight = page.locator("[data-glass-effect-preview=specular]");
    await highlight.scrollIntoViewIfNeeded();
    await expect(liquid).toHaveAttribute("data-playing", "");
    await expect(highlight).toHaveAttribute("data-playing", "");
    await expect(liquid.locator("[data-float]")).toBeVisible();
    const card = highlight.locator("[data-slot=card]");
    await expect(card).toHaveAttribute("data-specular", "");
    const box = await card.boundingBox();
    if (!box) throw new Error("no card box");
    const x = () =>
      card.evaluate((node) => (node as HTMLElement).style.getPropertyValue("--specular-x"));
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
    await expect.poll(async () => Number.parseFloat(await x())).toBeLessThan(box.width * 0.35);
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
    await expect.poll(async () => Number.parseFloat(await x())).toBeGreaterThan(box.width * 0.65);
  });

  test("sits after Theming and tokens in the sidebar and has every section", async ({ page }) => {
    await page.goto("/docs/looks");
    await expect(page.getByRole("heading", { level: 1, name: "Looks" })).toBeVisible();
    const sidebar = page.getByRole("navigation", { name: "Docs" }).first();
    const items = await sidebar.getByRole("link").allTextContents();
    const theming = items.findIndex((text) => text.includes("Theming and tokens"));
    expect(items[theming + 1]).toContain("Looks");
    for (const name of [
      "The five looks",
      "Set a look",
      "Tokens each look sets",
      "Glass in detail",
      "Liquid and the moving highlight",
      "Accessibility",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    const main = page.getByRole("main");
    await expect(main).toContainText("npx kolamui theme set look=glass");
    await expect(main).toContainText("npx kolamui init --look glass");
    await expect(main).toContainText('<section data-look="brutal">');
    for (const attribute of ["data-chrome", "data-float", "data-backdrop"]) {
      await expect(main.getByText(attribute, { exact: true }).first()).toBeVisible();
    }
    await expect(main.locator('a[href="/interactions/glass-refraction"]')).toBeVisible();
    await expect(main.locator('a[href="/interactions/specular"]')).toBeVisible();
    // The Looks page at the top and at the end.
    const looks = main.locator('a[href="/looks"]');
    expect(await looks.count()).toBeGreaterThanOrEqual(3);
    await expect(looks.first()).toContainText("Open the Looks page");
    await expect(looks.last()).toContainText("Open the Looks page");
  });

  test("shows the five looks as cards that open the Looks page on that look", async ({ page }) => {
    await page.goto("/docs/looks");
    for (const [id, name] of showcaseLooks) {
      const card = page.locator(`[data-look-card="${id}"]`);
      await expect(card.getByTestId(`look-preview-${id}`)).toHaveAttribute("data-look", id);
      await expect(card.locator("[data-slot=card]")).toBeVisible();
      await expect(card).toContainText(`look=${id}`);
      await expect(card).toContainText("Suits");
      await expect(card.getByRole("link", { name: `Try ${name} →` })).toHaveAttribute(
        "href",
        `/looks?look=${id}`,
      );
    }
    await expect(page.locator('[data-look-card="enterprise"]')).toContainText("radius none");
    await expect(page.locator('[data-look-card="glass"]')).toContainText("moving highlight");
    await page.getByRole("link", { name: "Try Brutal →" }).click();
    await expect(page).toHaveURL(/\/looks\?look=brutal$/);
    await expect(page.getByTestId("looks-stage")).toHaveAttribute("data-look", "brutal");
  });

  test("lists the tokens each look sets in stacked groups like the colour groups, switching looks", async ({
    page,
  }) => {
    await page.goto("/docs/looks");
    const section = page.getByTestId("look-tokens");
    await expect(section).toContainText("Glass sets 29 tokens.");
    await expect(section).toContainText("21 of these reset to initial");
    // Every group is a heading with its count over its own table, all open.
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Page 1",
      "Chrome 3",
      "Floating controls 3",
      "Overlays 5",
      "Cards 5",
      "Fields 2",
      "Buttons 3",
      "Tabs 4",
      "Effects 3",
    ]);
    await expect(section.getByRole("table")).toHaveCount(9);
    await expect(section.getByRole("tablist")).toHaveCount(0);
    const floatBg = section
      .getByRole("table", { name: "Floating controls tokens" })
      .locator('[data-token="float-bg"]');
    await expect(floatBg).toContainText(
      "Dark color-mix(in oklab, var(--popover) 63%, transparent)",
    );
    await expect(floatBg.getByRole("button", { name: /^HC/ })).toBeVisible();
    // Another look: its own groups.
    await section
      .getByRole("radiogroup", { name: "Look" })
      .getByRole("radio", { name: "Brutal" })
      .click();
    await expect(section.getByRole("heading", { level: 3, name: "Shadows 1" })).toBeVisible();
    await expect(
      section
        .getByRole("table", { name: "Shadows tokens" })
        .locator('[data-token="hard-shadow-color"]'),
    ).toContainText("Dark var(--accent)");
    await section
      .getByRole("radiogroup", { name: "Look" })
      .getByRole("radio", { name: "Flat" })
      .click();
    await expect(section).toContainText("Flat sets no tokens");
    await expect(section.getByRole("table")).toHaveCount(0);
  });
});

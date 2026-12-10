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
    const canvas = showcase.stage.locator("[data-background-canvas=molten]");
    await expect(canvas).toHaveAttribute("data-running", "");
    // Off screen, it stops.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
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

  test("Liquid turns on liquid glass and specular in Chromium", async ({ page }) => {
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
      ["Refraction", "--glass-refraction", "49"],
      ["Liquid blur", "--glass-liquid-blur", "4px"],
      ["Frost blur", "--overlay-filter", "blur(29px) saturate(180%)"],
      ["Tint", "--overlay-bg", "color-mix(in oklab, var(--popover) 67%, transparent)"],
      ["Highlight size", "--specular-size", "181px"],
      ["Highlight intensity", "--specular-intensity", "21%"],
    ] as const;
    for (const [name, token, value] of sliders) {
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
      const row = showcase.tokens.locator(`[data-token="${token}"]`);
      await expect(row).toHaveAttribute("data-tag", /changed/);
      await expect(row).toContainText(value);
    }
    // Reset puts every slider back.
    await showcase.rail.getByRole("button", { name: "Reset" }).click();
    await expect(showcase.tokens.locator('[data-tag="changed"]')).toHaveCount(0);
    expect(
      await showcase.stage.evaluate((node) =>
        (node as HTMLElement).style.getPropertyValue("--overlay-bg"),
      ),
    ).toBe("");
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

  test("the token panel lists the look's tokens by group, marks dark and solid values, and copies the CSS", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const showcase = await openLooksShowcase(page);
    const { tokens } = showcase;
    await expect(tokens).toContainText('Glass sets 29 tokens in [data-look="glass"].');
    for (const group of ["Page", "Chrome", "Floating controls", "Overlays", "Cards", "Effects"]) {
      await expect(tokens.locator(`[data-group="${group}"]`)).toBeVisible();
    }
    await expect(tokens.locator('[data-token="--specular-intensity"]')).toContainText("20%");
    // Dark values are marked.
    await showcase.pickMode("Dark");
    await expect(tokens.locator('[data-token="--chrome-alpha"]')).toHaveAttribute(
      "data-tag",
      "dark",
    );
    await expect(tokens).toContainText("dark values are marked");
    // Solid values in high contrast.
    await showcase.pickMode("High contrast");
    const solid = tokens.locator('[data-token="--card-bg"]');
    await expect(solid).toHaveAttribute("data-tag", "solid");
    await expect(solid).toContainText("initial");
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

  test("the theming page links to the showcase", async ({ page }) => {
    await page.goto("/docs/theming");
    const links = page.locator('main a[href="/docs/looks"]');
    await expect(links).toHaveCount(2);
    await page.getByRole("link", { name: "Compare the looks" }).click();
    await expect(page).toHaveURL(/\/docs\/looks$/);
    await expect(page.getByTestId("looks-stage")).toBeVisible();
  });
});

import { expect, type Locator, type Page, test } from "@playwright/test";
import { openLooksSample } from "./looks-sample";

const playground = (page: Page) => page.getByTestId("effect-playground");
const scene = (page: Page) => page.getByTestId("glass-scene");
const toggle = (page: Page, name: string) => page.getByRole("switch", { name });
const notice = "Liquid refraction needs a Chromium browser. This shows frosted glass.";

/** The filter glass refraction attached to a layer, or "" when it has none. */
const filterId = (layer: Locator) =>
  layer.evaluate(
    (node) => /url\("?#([^")]+)"?\)/.exec((node as HTMLElement).style.backdropFilter)?.[1] ?? "",
  );

/** The filter's region and its shift, as the page has it. */
const filterOf = (page: Page, id: string) =>
  page.evaluate((name) => {
    const filter = document.getElementById(name);
    return {
      width: filter?.getAttribute("width"),
      height: filter?.getAttribute("height"),
      map: filter?.querySelector("feImage")?.getAttribute("href")?.slice(0, 22),
      scale: filter?.querySelector("feDisplacementMap")?.getAttribute("scale"),
    };
  }, id);

/** The light's place on a layer, as specular sets it. */
const light = (layer: Locator) =>
  layer.evaluate((node) => ({
    on: node.hasAttribute("data-specular"),
    x: (node as HTMLElement).style.getPropertyValue("--specular-x"),
    y: (node as HTMLElement).style.getPropertyValue("--specular-y"),
    image: getComputedStyle(node).backgroundImage,
  }));

async function openEffect(page: Page, name: "glass-refraction" | "specular") {
  await page.goto(`/interactions/${name}`);
  await expect(playground(page)).toBeVisible();
  // Hydrated: the page's own effect is installed once its switch says it is on.
  await expect(playground(page)).toHaveAttribute(
    name === "glass-refraction" ? "data-liquid" : "data-highlight",
    "",
  );
}

test.describe("US-MOT-18 the glass refraction page", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("has the playground, its words from the item, Chromium and Glass look tags", async ({
    page,
  }) => {
    await openEffect(page, "glass-refraction");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Glass refraction");
    await expect(page.getByTestId("effect-tags").getByRole("listitem")).toHaveText([
      "Component effect",
      "Chromium",
      "Glass look",
    ]);
    await expect(page.locator("main h2")).toHaveText([
      "Playground",
      "Installation",
      "How it works",
      "Reduced motion",
      "Browsers",
      "Write your own",
      "Accessibility",
    ]);
    await expect(page.locator("main")).toContainText(
      "Glass edges bend what is behind them, like the rim of a lens.",
    );
    await expect(page.getByTestId("install-note")).toHaveText(
      "Writes lib/effects/glass-refraction.ts, then prints the line to add: Pass glassRefraction to ThemeProvider: <ThemeProvider effects={[glassRefraction]}>.",
    );
    await expect(page.locator("[data-install]")).toContainText("npx kolamui add glass-refraction");
    await expect(page.getByTestId("playground-code")).toContainText(
      'import { glassRefraction } from "@/lib/effects/glass-refraction"',
    );
    await expect(page.locator("main")).toContainText("Refraction doesn't move, so it stays on.");
    await expect(page.locator("main")).toContainText("Chromium browsers: Chrome, Edge, Arc");
    await expect(toggle(page, "Glass refraction on")).toBeChecked();
    await expect(toggle(page, "Moving highlight")).not.toBeChecked();
    await expect(toggle(page, "Reduced motion")).not.toBeChecked();
    await expect(playground(page)).toContainText("Move the pointer over the glass");
    // Chromium refracts, so there is nothing to explain.
    await expect(page.getByTestId("frosted-notice")).toHaveCount(0);
  });

  test("the scene is the Night bus in the Glass look with a real header, dialog and toolbar", async ({
    page,
  }) => {
    await openEffect(page, "glass-refraction");
    await expect(scene(page)).toHaveAttribute("data-look", "glass");
    await expect(scene(page).locator("[data-chrome]")).toHaveText("AcmeOverviewInvoicesCustomers");
    const dialog = scene(page).getByRole("region", { name: "Delete invoice?" });
    await expect(dialog).toHaveAttribute("data-slot", "dialog-content");
    // Shown in place: no modal, nothing takes focus from the page.
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const toolbar = scene(page).getByRole("toolbar", { name: "Playback" });
    await expect(toolbar).toHaveAttribute("data-float", "");
    await expect(toolbar.getByRole("button")).toHaveCount(3);
    await expect(scene(page)).toContainText("Night bus · dark backdrop");
  });

  test("bends the scene's header, dialog and toolbar with a displacement filter, and stops when switched off", async ({
    page,
  }) => {
    await openEffect(page, "glass-refraction");
    const layers = [
      scene(page).locator("[data-chrome]"),
      scene(page).locator('[data-slot="dialog-content"]'),
      scene(page).locator("[data-float]"),
    ];
    for (const layer of layers) {
      const id = await filterId(layer);
      expect(id).not.toBe("");
      expect(await layer.evaluate((node) => getComputedStyle(node).backdropFilter)).toContain(
        "blur(3px)",
      );
      const filter = await filterOf(page, id);
      const box = await layer.evaluate((node) => [
        (node as HTMLElement).offsetWidth,
        (node as HTMLElement).offsetHeight,
      ]);
      expect([filter.width, filter.height]).toEqual(box.map(String));
      expect(filter.map).toBe("data:image/png;base64,");
      expect(filter.scale).toBe("48");
    }
    await toggle(page, "Glass refraction on").click();
    for (const layer of layers) expect(await filterId(layer)).toBe("");
    expect(
      await layers[1]?.evaluate((node) => getComputedStyle(node).backdropFilter),
    ).not.toContain("url(");
    await expect(page.locator('[data-slot="glass-refraction-filters"]')).toHaveCount(0);
  });

  test("draws a new map for a layer once its size settles", async ({ page }) => {
    await openEffect(page, "glass-refraction");
    const chrome = scene(page).locator("[data-chrome]");
    const before = await filterId(chrome);
    await page.setViewportSize({ width: 1200, height: 1000 });
    await expect.poll(() => filterId(chrome)).not.toBe(before);
    const id = await filterId(chrome);
    const width = await chrome.evaluate((node) => (node as HTMLElement).offsetWidth);
    expect((await filterOf(page, id)).width).toBe(String(width));
    await expect(page.locator(`#${before}`)).toHaveCount(0);
  });

  test("outside Chromium it says why and leaves the glass frosted, attaching and logging nothing", async ({
    page,
  }) => {
    const logged: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning") logged.push(message.text());
    });
    // How Safari and Firefox look to the effect: no Chromium brand.
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
    });
    await page.goto("/interactions/glass-refraction");
    await expect(page.getByTestId("frosted-notice")).toHaveText(notice);
    // Above the scene.
    const [noticeBox, sceneBox] = [
      await page.getByTestId("frosted-notice").boundingBox(),
      await scene(page).boundingBox(),
    ];
    expect((noticeBox?.y ?? 0) + (noticeBox?.height ?? 0)).toBeLessThanOrEqual(sceneBox?.y ?? 0);
    await expect(toggle(page, "Glass refraction on")).toBeChecked();
    await page.waitForTimeout(300);
    for (const selector of ["[data-chrome]", '[data-slot="dialog-content"]', "[data-float]"]) {
      const layer = scene(page).locator(selector);
      expect(await filterId(layer)).toBe("");
      // Frosted: the look's own blur.
      expect(await layer.evaluate((node) => getComputedStyle(node).backdropFilter)).toMatch(
        /^blur\(\d+px\)/,
      );
    }
    await expect(page.locator('[data-slot="glass-refraction-filters"]')).toHaveCount(0);
    expect(logged).toEqual([]);
  });
});

test.describe("US-MOT-18 glass refraction in an app's glass layers", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("bends a dialog, a Select popup, a data-chrome header and data-float toolbars", async ({
    page,
  }) => {
    const sample = await openLooksSample(page, { look: "glass", effects: "glass-refraction" });
    await expect.poll(() => filterId(sample.chrome)).not.toBe("");
    expect(await filterId(sample.dialog)).not.toBe("");
    expect(await filterId(sample.float.none)).not.toBe("");
    await sample.select.click();
    const popup = page.locator('[data-slot="select-popup"]');
    await expect(popup).toBeVisible();
    await expect.poll(() => filterId(popup)).not.toBe("");
  });

  test("gives same-size layers one map", async ({ page }) => {
    const sample = await openLooksSample(page, { look: "glass", effects: "glass-refraction" });
    await expect.poll(() => filterId(sample.float.none)).not.toBe("");
    const ids = await Promise.all(
      [sample.float.none, sample.float.dark, sample.float.light, sample.float.busy].map(filterId),
    );
    expect(new Set(ids).size).toBe(1);
    const maps = await page.evaluate(() =>
      [...document.querySelectorAll('[data-slot="glass-refraction-filters"] feImage')].map((map) =>
        map.getAttribute("href"),
      ),
    );
    expect(new Set(maps).size).toBe(maps.length);
  });

  test("skips a layer larger than the window", async ({ page }) => {
    await openLooksSample(page, { look: "glass", effects: "glass-refraction" });
    const wide = await page.evaluate(async () => {
      const layer = document.createElement("div");
      layer.setAttribute("data-float", "");
      layer.style.cssText = `position:absolute;top:0;left:0;width:${innerWidth + 200}px;height:60px`;
      document.querySelector("main")?.append(layer);
      await new Promise((resolve) => setTimeout(resolve, 400));
      return layer.style.backdropFilter;
    });
    expect(wide).toBe("");
  });

  for (const [what, query] of [
    ["Flat", { look: "flat" }],
    ["Brutal", { look: "brutal" }],
    ["high contrast", { look: "glass", theme: "high-contrast" }],
    ["reduced transparency", { look: "glass", transparency: "reduce" }],
  ] as const) {
    test(`draws neither effect in ${what}`, async ({ page }) => {
      const sample = await openLooksSample(page, {
        ...query,
        effects: "glass-refraction,specular",
      });
      await page.waitForTimeout(300);
      for (const layer of [sample.chrome, sample.dialog, sample.float.none, sample.card]) {
        expect(await filterId(layer)).toBe("");
        expect((await light(layer)).on).toBe(false);
      }
      await expect(page.locator("[data-specular]")).toHaveCount(0);
    });
  }

  test("lets go when reduced transparency is turned on, and bends again when it is off", async ({
    page,
  }) => {
    const sample = await openLooksSample(page, {
      look: "glass",
      effects: "glass-refraction,specular",
    });
    await expect.poll(() => filterId(sample.dialog)).not.toBe("");
    await page.evaluate(() => document.documentElement.setAttribute("data-transparency", "reduce"));
    await expect.poll(() => filterId(sample.dialog)).toBe("");
    await expect(page.locator("[data-specular]")).toHaveCount(0);
    await page.evaluate(() => document.documentElement.removeAttribute("data-transparency"));
    await expect.poll(() => filterId(sample.dialog)).not.toBe("");
  });

  test("draws neither with the system's more contrast setting", async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
    const sample = await openLooksSample(page, {
      look: "glass",
      effects: "glass-refraction,specular",
    });
    await page.waitForTimeout(300);
    expect(await filterId(sample.dialog)).toBe("");
    await expect(page.locator("[data-specular]")).toHaveCount(0);
  });
});

test.describe("US-MOT-18 the specular page", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("starts with the moving highlight on and glass refraction off, with no browser notice", async ({
    page,
  }) => {
    await openEffect(page, "specular");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Specular");
    await expect(page.getByTestId("effect-tags").getByRole("listitem")).toHaveText([
      "Component effect",
      "All browsers",
      "Glass look",
    ]);
    await expect(toggle(page, "Moving highlight")).toBeChecked();
    await expect(toggle(page, "Glass refraction on")).not.toBeChecked();
    await expect(page.getByTestId("frosted-notice")).toHaveCount(0);
    expect(await filterId(scene(page).locator("[data-chrome]"))).toBe("");
    await expect(page.getByTestId("install-note")).toHaveText(
      "Writes lib/effects/specular.ts and lib/effects/specular.css, then prints the line to add: Pass specular to ThemeProvider: <ThemeProvider effects={[specular]}>.",
    );
  });

  test("a soft white light at 20% follows the pointer over the glass", async ({ page }) => {
    await openEffect(page, "specular");
    const toolbar = scene(page).locator("[data-float]");
    await toolbar.scrollIntoViewIfNeeded();
    const box = await toolbar.boundingBox();
    if (!box) throw new Error("no toolbar");
    await page.mouse.move(box.x + 30, box.y + 12);
    await expect.poll(async () => (await light(toolbar)).x).toBe("30px");
    expect(await light(toolbar)).toMatchObject({ on: true, y: "12px" });
    expect((await light(toolbar)).image).toBe(
      "radial-gradient(180px at 30px 12px, color(srgb 1 1 1 / 0.2), rgba(0, 0, 0, 0) 70%)",
    );
    await page.mouse.move(box.x + 70, box.y + 20);
    await expect.poll(async () => (await light(toolbar)).x).toBe("70px");
    // The header and the dialog are lit too.
    for (const layer of ["[data-chrome]", '[data-slot="dialog-content"]']) {
      expect((await light(scene(page).locator(layer))).on).toBe(true);
    }
  });

  test("with reduced motion the light stays still at the top-left edge", async ({ page }) => {
    await openEffect(page, "specular");
    await toggle(page, "Reduced motion").click();
    const toolbar = scene(page).locator("[data-float]");
    const box = await toolbar.boundingBox();
    if (!box) throw new Error("no toolbar");
    await page.mouse.move(box.x + 30, box.y + 12);
    await page.mouse.move(box.x + 60, box.y + 18);
    await page.waitForTimeout(200);
    expect(await light(toolbar)).toEqual({
      on: true,
      x: "",
      y: "",
      image: "radial-gradient(180px at 0px 0px, color(srgb 1 1 1 / 0.2), rgba(0, 0, 0, 0) 70%)",
    });
  });

  test("the system's reduced motion holds it still too", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openEffect(page, "specular");
    const toolbar = scene(page).locator("[data-float]");
    const box = await toolbar.boundingBox();
    if (!box) throw new Error("no toolbar");
    await page.mouse.move(box.x + 30, box.y + 12);
    await page.waitForTimeout(200);
    expect((await light(toolbar)).x).toBe("");
  });

  test("lights glass cards in an app, and follows the pointer over them", async ({ page }) => {
    const sample = await openLooksSample(page, { look: "glass", effects: "specular" });
    await expect.poll(async () => (await light(sample.card)).on).toBe(true);
    const box = await sample.card.boundingBox();
    if (!box) throw new Error("no card");
    await page.mouse.move(box.x + 40, box.y + 20);
    await expect.poll(async () => (await light(sample.card)).x).toBe("40px");
  });
});

test.describe("US-MOT-18 on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const name of ["glass-refraction", "specular"] as const) {
    test(`/interactions/${name} fits 390 px with no sideways scroll`, async ({ page }) => {
      await openEffect(page, name);
      await scene(page).scrollIntoViewIfNeeded();
      const widths = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth,
        view: document.documentElement.clientWidth,
      }));
      expect(widths.page).toBeLessThanOrEqual(widths.view);
      for (const part of [
        scene(page).locator("[data-chrome]"),
        scene(page).locator('[data-slot="dialog-content"]'),
        scene(page).locator("[data-float]"),
      ]) {
        const box = await part.boundingBox();
        expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
      }
    });
  }
});

test.describe("US-MOT-18 the gallery and the menu", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the gallery's cards open both pages, with nothing marked Soon", async ({ page }) => {
    await page.goto("/interactions");
    const section = page.getByTestId("component-effects");
    await expect(section.locator("[data-soon], [data-slot=soon]")).toHaveCount(0);
    for (const [name, title] of [
      ["glass-refraction", "Glass refraction"],
      ["specular", "Specular"],
    ] as const) {
      const link = section.locator(`[data-effect="${name}"]`).getByRole("link", { name: title });
      await expect(link).toHaveAttribute("href", `/interactions/${name}`);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`/interactions/${name}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await page.goBack();
    }
  });

  test("glass refraction's card bends its toolbar while it plays", async ({ page }) => {
    await page.goto("/interactions");
    const card = page.locator(
      '[data-testid="component-effect-card"][data-effect="glass-refraction"]',
    );
    await card.scrollIntoViewIfNeeded();
    const toolbar = card.locator("[data-float]");
    expect(await filterId(toolbar)).toBe("");
    await card.hover();
    await expect(card).toHaveAttribute("data-playing", "");
    await expect.poll(() => filterId(toolbar)).not.toBe("");
    await page.mouse.move(5, 5);
    await expect.poll(() => filterId(toolbar)).toBe("");
  });

  test("the effect menu links Ripple, Glass refraction and Specular", async ({ page }) => {
    await openEffect(page, "specular");
    const nav = page.getByRole("navigation", { name: "Interactions" });
    await expect(nav.getByRole("link", { name: "Specular" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await nav.getByRole("link", { name: "Glass refraction" }).click();
    await expect(page).toHaveURL(/\/interactions\/glass-refraction$/);
    await expect(
      page.getByRole("navigation", { name: "Interactions" }).locator("[data-soon]"),
    ).toHaveCount(0);
  });
});

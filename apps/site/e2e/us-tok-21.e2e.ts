import { expect, type Locator, test } from "@playwright/test";
import { alphaOf, backgroundAlpha, openLooksSample } from "./looks-sample";

/** The relative luminance of an element's text colour, 0 for black to 1 for white. */
function textLuminance(locator: Locator): Promise<number> {
  return locator.evaluate((element) => {
    const probe = document.createElement("canvas").getContext("2d");
    if (!probe) return Number.NaN;
    probe.fillStyle = getComputedStyle(element).color;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...probe.getImageData(0, 0, 1, 1).data].map((value) => {
      const c = value / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  });
}

const buttonOf = (toolbar: Locator) => toolbar.getByRole("button", { name: "Pause" });

test.describe("US-TOK-21 glass floating controls take a tint that suits what is behind them", () => {
  test("a dark backdrop gives a black 34% tint, a white 18% border and light text", async ({
    page,
  }) => {
    const { float } = await openLooksSample(page, { look: "glass" });
    await expect(float.dark).toHaveCSS("background-color", "rgba(0, 0, 0, 0.34)");
    await expect(float.dark).toHaveCSS("border-top-color", "rgba(255, 255, 255, 0.18)");
    await expect(float.dark).toHaveCSS("backdrop-filter", "blur(24px) saturate(1.8)");
    await expect.poll(() => textLuminance(buttonOf(float.dark))).toBeGreaterThan(0.6);
  });

  test("a light backdrop gives a white 52% tint with dark text, in dark mode too", async ({
    page,
  }) => {
    for (const mode of ["light", "dark"]) {
      const { float } = await openLooksSample(page, { look: "glass", mode });
      await expect(float.light).toHaveCSS("background-color", "rgba(255, 255, 255, 0.52)");
      await expect.poll(() => textLuminance(buttonOf(float.light)), mode).toBeLessThan(0.1);
    }
  });

  test("a busy backdrop gives popover at 84% with a 32px blur", async ({ page }) => {
    const { float } = await openLooksSample(page, { look: "glass" });
    await expect.poll(() => backgroundAlpha(float.busy)).toBeCloseTo(0.84, 2);
    await expect(float.busy).toHaveCSS("backdrop-filter", "blur(32px) saturate(1.4)");
  });

  test("with no hint, controls are popover at 58% in light and 63% in dark", async ({ page }) => {
    const light = await openLooksSample(page, { look: "glass" });
    await expect.poll(() => backgroundAlpha(light.float.none)).toBeCloseTo(0.58, 2);
    await expect(light.float.none).toHaveCSS("backdrop-filter", "blur(24px) saturate(1.8)");
    const dark = await openLooksSample(page, { look: "glass", mode: "dark" });
    await expect.poll(() => backgroundAlpha(dark.float.none)).toBeCloseTo(0.63, 2);
  });

  for (const [name, query] of [
    ["high contrast", { theme: "high-contrast" }],
    ['data-transparency="reduce"', { transparency: "reduce" }],
  ] as const) {
    test(`${name} makes every hinted control solid popover`, async ({ page }) => {
      const { float } = await openLooksSample(page, { look: "glass", ...query });
      for (const toolbar of Object.values(float)) {
        await expect.poll(() => backgroundAlpha(toolbar)).toBe(1);
        await expect(toolbar).toHaveCSS("backdrop-filter", "none");
      }
    });
  }

  for (const [name, query] of [
    ["high contrast", { look: "glass", theme: "high-contrast" }],
    ["reduced transparency", { look: "glass", transparency: "reduce" }],
    ["Flat", { look: "flat" }],
    ["Brutal", { look: "brutal" }],
  ] as const) {
    test(`${name} ignores the dark and light hints: the page's own colours and text`, async ({
      page,
    }) => {
      const { float } = await openLooksSample(page, query);
      const drawn = (toolbar: Locator) =>
        Promise.all([
          toolbar.evaluate((element) => getComputedStyle(element).backgroundColor),
          buttonOf(toolbar).evaluate((element) => getComputedStyle(element).color),
          buttonOf(toolbar).evaluate((element) =>
            getComputedStyle(element).getPropertyValue("--foreground").trim(),
          ),
        ]);
      // Colours ease in when the page sets its theme, so compare once they have settled.
      const settled = async () => [
        await drawn(float.none),
        await drawn(float.dark),
        await drawn(float.light),
      ];
      await expect
        .poll(async () => {
          const [plain, dark, light] = await settled();
          return (
            JSON.stringify(dark) === JSON.stringify(plain) &&
            JSON.stringify(light) === JSON.stringify(plain)
          );
        })
        .toBe(true);
      // A light page keeps its dark text under a dark hint.
      await expect.poll(() => textLuminance(buttonOf(float.dark))).toBeLessThan(0.1);
    });
  }

  test("Flat draws every floating toolbar as solid popover with a border and shadow", async ({
    page,
  }) => {
    const { float } = await openLooksSample(page, { look: "flat" });
    for (const toolbar of Object.values(float)) {
      await expect.poll(() => backgroundAlpha(toolbar)).toBe(1);
      await expect(toolbar).toHaveCSS("backdrop-filter", "none");
      await expect(toolbar).toHaveCSS("border-top-width", "1px");
      expect(alphaOf(await toolbar.evaluate((el) => getComputedStyle(el).borderTopColor))).toBe(1);
      await expect(toolbar).not.toHaveCSS("box-shadow", "none");
    }
  });

  test("the theming page shows the real toolbar over each hinted picture", async ({ page }) => {
    await page.goto("/docs/theming");
    const tile = page.locator("[data-glass-tile=float]");
    const night = tile.locator("[data-glass-backdrop=night-bus] [data-float]");
    const plain = tile.locator("[data-glass-backdrop=plain] [data-float]");
    const print = tile.locator("[data-glass-backdrop=block-print] [data-float]");
    await expect(night).toHaveAttribute("role", "toolbar");
    await expect(night).toHaveCSS("background-color", "rgba(0, 0, 0, 0.34)");
    await expect(plain).toHaveCSS("background-color", "rgba(255, 255, 255, 0.52)");
    await expect.poll(() => backgroundAlpha(print)).toBeCloseTo(0.84, 2);
    await expect.poll(() => textLuminance(buttonOf(night))).toBeGreaterThan(0.6);
    await expect(tile.getByText("popover colour at 58%")).toBeVisible();
  });

  test("the theming page's glass section fits a 390px phone without sideways scrolling", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/docs/theming");
    const section = page.locator("[data-slot=glass-surfaces]");
    await section.scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    // The tiles stack, and each fits inside the section.
    const box = await section.boundingBox();
    for (const tile of await section.locator("[data-glass-tile]").all()) {
      const tileBox = await tile.boundingBox();
      expect(tileBox?.width ?? 0).toBeLessThanOrEqual((box?.width ?? 0) + 0.5);
      for (const toolbar of await tile.locator("[data-float]").all()) {
        const toolbarBox = await toolbar.boundingBox();
        expect((toolbarBox?.x ?? 0) + (toolbarBox?.width ?? 0)).toBeLessThanOrEqual(
          (tileBox?.x ?? 0) + (tileBox?.width ?? 0),
        );
      }
    }
    const [chrome, float] = await section.locator("[data-glass-tile]").all();
    expect((await float?.boundingBox())?.y ?? 0).toBeGreaterThan(
      ((await chrome?.boundingBox())?.y ?? 0) + 10,
    );
  });
});

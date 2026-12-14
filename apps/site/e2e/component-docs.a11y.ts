import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { componentExamples } from "./support/component-examples";
import { measureTouchTargets } from "./support/touch-targets";

// Axe over the component index, component pages and an effect page (/effects/<name>, with its
// playground), in light and dark, at desktop and phone widths, and over every extra example in
// the preview route.
const pages = [
  "/docs/components",
  "/docs/components/dialog",
  "/docs/components/theme-provider",
  "/docs/components/shadcn",
  "/effects/marquee",
];

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1280, 390]) {
    test.describe(`component docs · ${scheme} · ${width} px`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme: scheme });

      for (const path of pages) {
        test(`${path} has no axe violations`, async ({ page }) => {
          await page.goto(path);
          if (path.startsWith("/effects/")) {
            // An effect page has its playground in the page, not a preview frame.
            await expect(page.locator("[data-testid=effect-playground][data-ready]")).toBeVisible();
          } else if (path !== "/docs/components/shadcn" && path !== "/docs/components") {
            const frame = page.frameLocator('[data-testid="component-preview"]');
            await expect(frame.locator("main[data-ready]")).toBeAttached({ timeout: 30_000 });
          }
          const results = await new AxeBuilder({ page }).analyze();
          expect(results.violations).toEqual([]);
        });
      }
    });
  }
}

test("the Customise rail on Style and Props has no axe violations, and the phone sheet too", async ({
  page,
}) => {
  const frame = page.frameLocator('[data-testid="component-preview"]');
  await page.goto("/docs/components/field");
  await page.getByRole("button", { name: "Brutal" }).click();
  await expect(frame.locator('main[data-look="brutal"][data-ready]')).toBeAttached();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("tab", { name: "Props" }).click();
  await page.getByRole("switch", { name: "Required" }).click();
  await expect(frame.locator("main[data-ready] [data-single-instance]")).toBeAttached();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId("customise-button").click();
  const sheet = page.getByRole("dialog", { name: "Customise" });
  await expect(sheet.getByRole("tablist", { name: "Customise" })).toBeVisible();
  // The sheet slides up; check its colours once it has.
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

for (const scheme of ["light", "dark"] as const) {
  test(`the preview block with its Props tab, a device frame and the reload state has no axe violations · ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1280, height: 900 });
    const frame = page.frameLocator('[data-testid="component-preview"]');
    await page.goto("/docs/components/button");
    await expect(frame.locator("main[data-ready]")).toBeAttached();
    await page.getByRole("tab", { name: "Props" }).click();
    const props = page.getByTestId("customise-panel").getByRole("tabpanel");
    await props.getByRole("combobox", { name: "Start icon" }).click();
    await page.getByRole("option", { name: "Plus" }).click();
    await props.getByRole("textbox", { name: "Label" }).fill("Save");
    await expect(props.getByTestId("not-adjustable")).toBeVisible();
    await expect(page.getByTestId("stage-caption")).toContainText("Save");
    await expect(
      page.locator(
        "[data-slot=select-popup][data-open], [data-slot=select-popup][data-ending-style]",
      ),
    ).toHaveCount(0);
    await expect(frame.locator("main[data-ready] [data-single-instance]")).toBeAttached();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole("tab", { name: "Style" }).click();
    await page
      .getByRole("radiogroup", { name: "Device" })
      .getByRole("radio", { name: "Phone" })
      .click();
    await expect(page.locator("[data-device-frame=phone]")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // Hold the next preview back, to check the dimmed frame and its spinner.
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(/\/preview\/button\?.*primitives=radix/, async (route) => {
      await held;
      await route.continue();
    });
    await page
      .getByRole("radiogroup", { name: "Primitives" })
      .getByRole("radio", { name: "Radix" })
      .click();
    await expect(page.getByRole("status", { name: "Loading preview" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    release();
    await expect(page.getByRole("status", { name: "Loading preview" })).toHaveCount(0);
  });
}

test("the folded rail, the code header and All variants have no axe violations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const frame = page.frameLocator('[data-testid="component-preview"]');
  await page.goto("/docs/components/button");
  await expect(frame.locator("main[data-ready]")).toBeAttached();
  await page.getByRole("button", { name: "Hide customise panel" }).click();
  await expect(page.getByRole("button", { name: "Show customise panel" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("tab", { name: "Code" }).click();
  await expect(page.getByTestId("code-header")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto("/docs/components/field?example=all-variants");
  await expect(frame.locator("main[data-ready]")).toBeAttached();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

for (const look of ["glass", "brutal", "material", "enterprise"]) {
  for (const mode of ["light", "dark"]) {
    test(`field with a floating label · ${look} · ${mode} has no axe violations`, async ({
      page,
    }) => {
      await page.goto(`/preview/field?example=floating-label&look=${look}&mode=${mode}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
}

test("the Code tab and its phone menu have no axe violations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/components/dialog");
  await page.getByRole("tab", { name: "Code" }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "More", exact: true }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  // The menu fades in; check its colours once it has.
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

const examples = [
  "with-a-form",
  "destructive-confirmation",
  "scrollable-content",
  "nested-dialog",
  "drawer-on-phones",
];
const looks = ["mode=light", "mode=dark", "theme=high-contrast", "theme=turmeric&mode=dark"];

for (const example of examples) {
  for (const look of looks) {
    for (const primitives of ["base-ui", "radix"]) {
      test(`dialog example ${example} · ${look} · ${primitives} has no axe violations`, async ({
        page,
      }) => {
        await page.goto(`/preview/dialog?example=${example}&${look}&primitives=${primitives}`);
        await expect(page.locator("main[data-ready]")).toBeVisible();
        // An open dialog fades in; check its colours once it has.
        await page.waitForFunction(() =>
          document.getAnimations().every((animation) => animation.playState !== "running"),
        );
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      });
    }
  }
}

// Every extra example of the most used components, in both modes and with both primitives.
for (const { name, slugs } of componentExamples) {
  for (const slug of slugs) {
    for (const mode of ["light", "dark"]) {
      for (const primitives of ["base-ui", "radix"]) {
        test(`${name} example ${slug} · ${mode} · ${primitives} has no axe violations`, async ({
          page,
        }) => {
          await page.goto(`/preview/${name}?example=${slug}&mode=${mode}&primitives=${primitives}`);
          await expect(page.locator("main[data-ready]")).toBeVisible();
          // Sheets, dialogs and menus that start open fade in; check their colours once they have.
          await page.waitForFunction(() =>
            document.getAnimations().every((animation) => animation.playState !== "running"),
          );
          expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        });
      }
    }
  }
}

test.describe("component docs touch targets", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const path of ["/docs/components", "/docs/components/dialog", "/effects/marquee"]) {
    test(`${path} has 44 × 44 px touch targets at 390 px under a coarse pointer`, async ({
      page,
    }) => {
      await page.goto(path);
      const small = await measureTouchTargets(page, "site");
      expect(small, small.map((t) => `${t.target}: ${t.width} × ${t.height}`).join("\n")).toEqual(
        [],
      );
    });
  }
});

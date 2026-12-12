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

test("the Customise rail with a Props group has no axe violations, open on a phone too", async ({
  page,
}) => {
  await page.goto("/docs/components/field");
  await expect(page.getByRole("group", { name: "Props" })).toBeVisible();
  await page.getByRole("button", { name: "Brutal" }).click();
  await expect(
    page.frameLocator('[data-testid="component-preview"]').locator("main[data-ready]"),
  ).toBeAttached();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Customise" }).click();
  await expect(page.getByRole("group", { name: "Preview" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("generated props, the folded rail, the code header and All variants have no axe violations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const frame = page.frameLocator('[data-testid="component-preview"]');
  await page.goto("/docs/components/button");
  await expect(page.getByRole("group", { name: "Props" })).toBeVisible();
  await expect(frame.locator("main[data-ready]")).toBeAttached();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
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

test("icon, text and number controls, Not adjustable here and the single instance have no axe violations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const frame = page.frameLocator('[data-testid="component-preview"]');
  await page.goto("/docs/components/button");
  const props = page.getByRole("group", { name: "Props" });
  await expect(props.getByTestId("not-adjustable")).toBeVisible();
  await props.getByRole("combobox", { name: "Start icon" }).click();
  await page.getByRole("option", { name: "Plus" }).click();
  await props.getByRole("textbox", { name: "Label" }).fill("Save");
  await expect(page.getByRole("button", { name: "Show all examples" })).toBeVisible();
  await expect(frame.locator("main[data-ready] [data-single-instance]")).toBeAttached();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto("/docs/components/progress");
  await expect(page.getByRole("group", { name: "Props" })).toBeVisible();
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

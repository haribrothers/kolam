import { expect, type Page, test } from "@playwright/test";
import { componentNames } from "./items";
import {
  componentSystem,
  controlHeight,
  cornerRadius,
  type Size,
} from "./support/component-system";
import {
  checkFocus,
  cornersOf,
  disabledLook,
  markDisabled,
  openQuiet,
  openStates,
} from "./support/system-checks";

const names = await componentNames();
const sized = Object.entries(componentSystem).flatMap(([item, row]) =>
  row.sizes ? row.sizes.sizes.map((size) => ({ item, size, part: row.sizes?.part ?? "" })) : [],
);

const heightOf = (page: Page, item: string, size: Size, part: string) =>
  page
    .locator(`[data-size-sample="${item}"][data-size="${size}"]`)
    .locator(part)
    .first()
    .evaluate((el) => el.getBoundingClientRect().height);

test.describe("US-CMP-35 one size, focus and state system", () => {
  test("every component folder has a row in the system table", () => {
    expect(Object.keys(componentSystem).sort()).toEqual(names);
  });

  test.describe("heights", () => {
    test("the size samples cover every sized control in the table", async ({ page }) => {
      await page.goto("/system/sizes");
      const samples = await page
        .locator("[data-size-sample]")
        .evaluateAll((els) =>
          els.map((el) => `${el.getAttribute("data-size-sample")} ${el.getAttribute("data-size")}`),
        );
      expect(samples.sort()).toEqual(sized.map(({ item, size }) => `${item} ${size}`).sort());
    });

    test("controls are 32, 38 and 44 px tall at sm, md and lg", async ({ page }) => {
      await page.goto("/system/sizes");
      for (const { item, size, part } of sized) {
        expect(await heightOf(page, item, size, part), `${item} ${size}`).toBe(controlHeight[size]);
      }
    });

    test.describe("on a touch screen", () => {
      test.use({ hasTouch: true, isMobile: true, viewport: { width: 1024, height: 900 } });

      test("every control is at least 44 px tall at every size", async ({ page }) => {
        await page.goto("/system/sizes");
        expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
        for (const { item, size, part } of sized) {
          expect(await heightOf(page, item, size, part), `${item} ${size}`).toBeGreaterThanOrEqual(
            44,
          );
        }
      });
    });
  });

  for (const item of names) {
    const row = componentSystem[item] ?? {};

    test(`${item}: corners follow their category`, async ({ page }) => {
      test.skip(!row.corners?.length, row.note ?? "no corners to check");
      await openStates(page, item);
      for (const [selector, corner] of row.corners ?? []) {
        const corners = await cornersOf(page, selector);
        expect(corners.length, `${selector} is on the states demo`).toBeGreaterThan(0);
        const wrong = corners
          .filter(({ radius, width, height }) =>
            corner === "full"
              ? radius < Math.min(width, height) / 2 - 0.5
              : radius !== cornerRadius[corner],
          )
          .map(({ radius, width, height }) => `${radius} px on ${width} × ${height}`);
        expect(wrong, `${selector} has ${corner} corners`).toEqual([]);
      }
    });

    test(`${item}: keyboard focus shows the ring, or the accent border and halo on fields`, async ({
      page,
    }) => {
      await openStates(page, item);
      const exceptions = (row.focusExceptions ?? []).map(([selector]) => selector);
      const missing = await checkFocus(page, exceptions, row.fieldTriggers ?? []);
      expect(
        missing,
        missing.map((m) => `${m.target}: wants ${m.expected}, shows ${m.shown}`).join("\n"),
      ).toEqual([]);
    });

    test(`${item}: disabled controls are 50 % opacity, keep a cue and have no hover`, async ({
      page,
    }) => {
      await openStates(page, item);
      const exceptions = (row.disabledExceptions ?? []).map(([selector]) => selector);
      const count = await markDisabled(page, exceptions);
      test.skip(count === 0, "no disabled state on the sheet");
      for (let index = 0; index < count; index++) {
        const marked = page.locator(`[data-system-disabled="${index}"]`);
        const before = await disabledLook(page, index);
        const item = row.disabledItems
          ? await marked.evaluate((el, selector) => el.matches(selector), row.disabledItems)
          : false;
        if (item && before.opacity === 1) {
          expect(before.faint, `${before.target} dims its text to the faint token`).toBe(true);
        } else {
          expect(before.opacity, `${before.target} is ${before.opacity} opacity`).toBe(0.5);
        }
        expect(before.announced, `${before.target} is announced as disabled`).toBe(true);
        expect(before.named, `${before.target} keeps its label`).toBe(true);

        const box = await marked.boundingBox();
        if (!box) continue;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        const hovered = await disabledLook(page, index);
        expect(hovered.look, `${before.target} has no hover style`).toBe(before.look);
        await page.mouse.move(0, 0);
      }
    });
  }
});

test.describe("US-CMP-35 the components overview sheet", () => {
  const sheets = [
    { id: "overview-light", title: "Kolam · Light", attrs: 'theme="kolam" mode="light"' },
    { id: "overview-dark", title: "Kolam · Dark", attrs: 'theme="kolam" mode="dark"' },
  ];
  const copy = [
    "Primary",
    "Secondary",
    "Outline",
    "Ghost",
    "Delete",
    "Small",
    "Focused",
    "Use at least 12 characters.",
    "Paid",
    "Due soon",
    "Overdue",
    "Theme published",
    "kolam-turmeric is live.",
    "Pro is a one-time purchase. Updates are included for life.",
    "Tooltip",
    "Corners",
  ];
  const samples = [
    "buttons",
    "fields",
    "badges",
    "tabs",
    "toast",
    "alert",
    "avatars",
    "tooltip",
    "kbd",
    "spinner",
  ];

  test("renders Kolam · Light and Kolam · Dark with every sample", async ({ page }) => {
    await openQuiet(page, "/system/overview");
    for (const sheet of sheets) {
      const section = page.getByTestId(sheet.id);
      await expect(section.getByRole("heading", { name: sheet.title })).toBeVisible();
      await expect(section.getByText(sheet.attrs)).toBeVisible();
      for (const text of copy) await expect(section.getByText(text).first()).toBeVisible();
      for (const sample of samples) {
        await expect(section.locator(`[data-sample="${sample}"]`), sample).toBeVisible();
      }
    }
  });

  test("every sample draws its colours from the tokens, in both modes", async ({ page }) => {
    await openQuiet(page, "/system/overview");
    await expect(page.getByTestId("overview-dark").getByText("Tooltip")).toBeVisible();
    for (const sheet of sheets) {
      const strays = await page.getByTestId(sheet.id).evaluate((section) => {
        // Every colour the tokens define, resolved for this sheet's mode, as "r,g,b".
        const names = new Set<string>();
        const visit = (rules: CSSRuleList) => {
          for (const rule of rules) {
            if (rule instanceof CSSStyleRule) {
              for (const name of rule.style) if (name.startsWith("--")) names.add(name);
            }
            if ("cssRules" in rule) visit((rule as CSSGroupingRule).cssRules);
          }
        };
        for (const styleSheet of document.styleSheets) visit(styleSheet.cssRules);
        const rgb = (colour: string) =>
          colour
            .match(/[\d.]+/g)
            ?.slice(0, 3)
            .join(",") ?? "";
        const host = document.createElement("span");
        host.style.color = "rgb(1, 2, 3)";
        const probe = document.createElement("span");
        host.appendChild(probe);
        section.appendChild(host);
        const palette = new Set<string>();
        for (const name of names) {
          probe.style.color = `var(${name})`;
          const value = getComputedStyle(probe).color;
          if (value !== "rgb(1, 2, 3)") palette.add(rgb(value));
        }
        host.remove();

        const transparent = (colour: string) =>
          colour === "transparent" || /rgba\([^)]*,\s*0\)$/.test(colour);
        const found: string[] = [];
        for (const el of [section, ...section.querySelectorAll("*")]) {
          const style = getComputedStyle(el);
          const used = [style.color, style.backgroundColor];
          for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
            if (Number.parseFloat(style[`border${side}Width`]) > 0) {
              used.push(style[`border${side}Color`]);
            }
          }
          if (el instanceof SVGElement) {
            for (const paint of [style.fill, style.stroke]) {
              if (paint.startsWith("rgb")) used.push(paint);
            }
          }
          for (const colour of used) {
            if (!transparent(colour) && !palette.has(rgb(colour))) {
              found.push(`${el.tagName.toLowerCase()} ${colour}`);
            }
          }
        }
        return found;
      });
      expect(strays, sheet.title).toEqual([]);
    }
  });

  test("the invalid password shows the danger border and the invalid halo in both modes", async ({
    page,
  }) => {
    await openQuiet(page, "/system/overview");
    for (const sheet of sheets) {
      const password = page.getByTestId(sheet.id).locator('[data-sample="invalid-password"]');
      await expect(password).toHaveAttribute("aria-invalid", "true");
      const look = await password.evaluate((el) => {
        const probe = document.createElement("span");
        probe.style.color = "var(--danger)";
        el.parentElement?.appendChild(probe);
        const danger = getComputedStyle(probe).color;
        probe.remove();
        const style = getComputedStyle(el);
        return { border: style.borderTopColor, danger, shadow: style.boxShadow };
      });
      expect(look.border, sheet.title).toBe(look.danger);
      expect(look.shadow, sheet.title).toMatch(/inset/);
      expect(look.shadow, sheet.title).toMatch(/0px 0px 0px 3px/);
    }
  });

  test("the focused sample shows the 2 px ring with a 2 px gap", async ({ page }) => {
    await openQuiet(page, "/system/overview");
    for (const sheet of sheets) {
      const shadow = await page
        .getByTestId(sheet.id)
        .locator('[data-sample="focused"]')
        .evaluate((el) => getComputedStyle(el).boxShadow);
      expect(shadow, sheet.title).toMatch(/0px 0px 0px 2px.*0px 0px 0px 4px/);
    }
  });
});

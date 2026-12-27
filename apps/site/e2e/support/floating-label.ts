import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * The floating label checks every form control's default example shares (US-CMP-04, D-204): the
 * example sits in a Field, and `?p.labelPlacement=floating` floats its label.
 */
export interface FloatingLabelCase {
  /** The registry item, such as `textarea`. */
  item: string;
  /** The control's border box inside the Field, such as `textarea` or `[data-slot=input-group]`. */
  surface: string;
  /** Empties the control and moves focus away, for an example that starts with a value. */
  rest?: (field: Locator, page: Page) => Promise<void>;
  /** Gives the control a value and moves focus away, for an example that starts empty. */
  rise?: (field: Locator, page: Page) => Promise<void>;
  /** Where the resting label sits: the middle of one line, or a textarea's first line. */
  restsOn?: "middle" | "first-line";
}

const looks = ["flat", "glass", "brutal", "material", "enterprise"] as const;
const modes = ["light", "dark"] as const;

/** Where the control's text goes: the first text entry, native select or Select trigger. */
const textEntry =
  'input:not([type="hidden"]):not([aria-hidden="true"]), textarea, select, [data-slot="select-trigger"]';

/** Moves focus out of the stage, as a click elsewhere on the page would. */
export async function leave(page: Page) {
  await page.locator("body").click({ position: { x: 2, y: 2 } });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
}

async function open(page: Page, item: string, query = "") {
  await page.goto(`/preview/${item}?p.labelPlacement=floating${query}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
  const field = page.locator("[data-slot=field][data-label-placement=floating]").first();
  return { field, label: field.locator("[data-slot=field-float] > label") };
}

const scaleOf = (label: Locator) => label.evaluate((el) => getComputedStyle(el).scale);

/** Waits for the label to stop moving, so it is measured where it rests. */
const settled = (label: Locator) =>
  label.evaluate((el) => Promise.allSettled(el.getAnimations().map((move) => move.finished)));

/** The label's box measured against the control's: inside its border on every side. */
async function inside(label: Locator, surface: Locator) {
  const control = await surface.elementHandle();
  return label.evaluate((labelElement, control) => {
    const box = (control as Element).getBoundingClientRect();
    const style = getComputedStyle(control as Element);
    const text = labelElement.getBoundingClientRect();
    return (
      text.top >= box.top + Number.parseFloat(style.borderTopWidth) &&
      text.bottom <= box.bottom - Number.parseFloat(style.borderBottomWidth) &&
      text.left >= box.left + Number.parseFloat(style.borderLeftWidth) &&
      text.right <= box.right - Number.parseFloat(style.borderRightWidth)
    );
  }, control);
}

/** How far the label's start edge sits from where the control's text starts, in px. */
async function offsetFromText(label: Locator, field: Locator) {
  const labelElement = await label.elementHandle();
  return field.evaluate(
    (root, [labelElement, selector]) => {
      const text = root.querySelector<HTMLElement>(selector as string);
      if (!text) return Number.NaN;
      const start =
        text.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(text).paddingLeft);
      return (labelElement as Element).getBoundingClientRect().left - start;
    },
    [labelElement, textEntry] as const,
  );
}

/** Defines the floating label tests for one control's default example. */
export function floatingLabelTests(c: FloatingLabelCase) {
  test.describe("in a floating-label Field (D-204)", () => {
    test("rests inside the control as its label, where its text starts", async ({ page }) => {
      const { field, label } = await open(page, c.item);
      const surface = field.locator(c.surface).first();
      await c.rest?.(field, page);
      await expect.poll(() => scaleOf(label)).not.toBe("0.8");
      await settled(label);
      // A real label whose for points at the control, not a placeholder.
      await expect(field.locator(`[id="${await label.getAttribute("for")}"]`)).toHaveCount(1);
      await expect.poll(() => inside(label, surface)).toBe(true);
      const box = await surface.boundingBox();
      const rest = await label.boundingBox();
      if (!box || !rest) throw new Error(`${c.item}: no layout`);
      if (c.restsOn === "first-line") {
        // On the textarea's first line, where its text starts.
        const line = await surface.evaluate((el) => {
          const style = getComputedStyle(el);
          return Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.paddingTop);
        });
        expect(Math.abs(rest.y - (box.y + line))).toBeLessThan(3);
      } else {
        expect(Math.abs(rest.y + rest.height / 2 - (box.y + box.height / 2))).toBeLessThan(3);
      }
      // It starts where the control's text starts: after an adornment, or at the padding.
      expect(Math.abs(await offsetFromText(label, field))).toBeLessThan(3);
    });

    test("rises to the top inside the border on focus and with a value, in the same place", async ({
      page,
    }) => {
      let { field, label } = await open(page, c.item);
      await c.rest?.(field, page);
      await expect.poll(() => scaleOf(label)).not.toBe("0.8");
      await settled(label);
      const rest = await label.boundingBox();
      await field.locator(textEntry).first().focus();
      await expect.poll(() => scaleOf(label)).toBe("0.8");
      await leave(page);
      if (c.rise) await c.rise(field, page);
      // An example that starts with a value shows it risen as it loads.
      else ({ field, label } = await open(page, c.item));
      await expect.poll(() => scaleOf(label)).toBe("0.8");
      await expect.poll(() => inside(label, field.locator(c.surface).first())).toBe(true);
      const risen = await label.boundingBox();
      expect(risen?.y ?? 0).toBeLessThan(rest?.y ?? 0);
      expect(Math.abs((risen?.x ?? 0) - (rest?.x ?? 0))).toBeLessThan(2);
    });

    test("stays inside the border risen, in every look, light and dark", async ({ page }) => {
      for (const look of looks) {
        for (const mode of modes) {
          const { field, label } = await open(page, c.item, `&look=${look}&mode=${mode}`);
          if (look !== "flat")
            await expect(page.locator("body")).toHaveAttribute("data-look", look);
          await c.rise?.(field, page);
          const message = `${c.item}, ${look}, ${mode}`;
          await expect.poll(() => scaleOf(label), { message }).toBe("0.8");
          await expect
            .poll(() => inside(label, field.locator(c.surface).first()), { message })
            .toBe(true);
        }
      }
    });

    test("starts from the right in right-to-left text", async ({ page }) => {
      const { field, label } = await open(page, c.item);
      await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
      // A narrower stage makes the field measure its label's start again.
      await page.setViewportSize({ width: 360, height: 900 });
      const surface = field.locator(c.surface).first();
      await expect.poll(() => inside(label, surface)).toBe(true);
      const box = await surface.boundingBox();
      const text = await label.boundingBox();
      if (!box || !text) throw new Error(`${c.item}: no layout`);
      expect(box.x + box.width - (text.x + text.width)).toBeLessThan(text.x - box.x);
    });
  });
}
